// Usage: node measure.ts [runs] [web] [electron]. Needs `pnpm build`. Prints the tables and writes `results`.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { arch, cpus, loadavg, release, tmpdir, totalmem } from "node:os";
import { createItems } from "./src/model.ts";
import path from "node:path";
import { _electron, chromium, type CDPSession, type Page } from "playwright";
import { preview } from "vite";
import { latencyLimits, scrollLimits, SLOWDOWN, updateLimit } from "./thresholds.ts";

type Action = keyof typeof latencyLimits;
interface Run {
  readonly host: string;
  readonly kit: string;
  readonly slowdown: number;
  readonly load: number;
  /** Frame intervals of the empty page: what the machine itself adds. */
  readonly emptyFrames: number[];
  readonly latency: Record<Action, number[]>;
  /** Main thread time per input, which does not depend on other processes. */
  readonly cpu: Record<Action, number>;
  readonly scrollFrames: number[];
  readonly scrollBusy: number;
  readonly updateBusy: number;
  readonly heap: number;
  readonly elements: number;
  readonly coldOpen: number[];
  readonly warmOpen: number[];
  readonly filterEcho: number[];
  readonly filterComplete: number[];
  readonly filterQueries: string[];
  readonly cssRulesBeforeScroll: number;
  readonly cssRulesAfterScroll: number;
}
declare global {
  interface Window {
    probe: {
      event: string; samples: number[]; frames: number[] | undefined;
      expected: Record<string, number[]>;
      filterEcho: number[]; filterComplete: number[]; filterQueries: string[];
      filterFailures: string[]; filterGeneration: number;
    };
  }
}

/** Runs in the page before its scripts. */
function installProbe() {
  const probe: Window["probe"] = {
    event: "", samples: [], frames: undefined, expected: {},
    filterEcho: [], filterComplete: [], filterQueries: [], filterFailures: [], filterGeneration: 0,
  };
  window.probe = probe;
  for (const type of ["keydown", "click", "pointermove"]) {
    addEventListener(
      type,
      (event) => {
        if (probe.event !== type) return;
        if (type === "keydown" && event.target instanceof HTMLInputElement && event.target.dataset["testid"] === "filter") {
          const input = event.target;
          const key = (event as KeyboardEvent).key;
          const query = key === "Backspace" ? input.value.slice(0, -1) : input.value + key;
          const expected = probe.expected[query];
          if (!expected) throw new Error(`Missing independent filter oracle: ${query}`);
          const generation = ++probe.filterGeneration;
          let echoed = false;
          requestAnimationFrame(function completed() {
            // Capture the correct DOM before this frame, not after a later React task commits.
            const echoedInFrame = input.value === query;
            const table = document.querySelector('[data-testid="table"]');
            const height = (table?.firstElementChild as HTMLElement | null)?.style.height;
            const ids = [...(table?.querySelectorAll('[aria-label^="Pin "]') ?? [])].map((row) => Number(row.getAttribute("aria-label")!.slice(4)));
            const correctInFrame = echoedInFrame && Number.parseFloat(height ?? "") === expected.length * 36 &&
              ids.length > 0 && ids.every((id, index) => id === expected[index]);
            const channel = new MessageChannel();
            channel.port1.onmessage = () => {
              if (generation !== probe.filterGeneration) {
                probe.filterFailures.push(`Superseded before completion: ${query}`);
                return;
              }
              if (!echoed && echoedInFrame) {
                probe.filterEcho.push(performance.now() - event.timeStamp);
                echoed = true;
              }
              if (correctInFrame) {
                probe.filterComplete.push(performance.now() - event.timeStamp);
                probe.filterQueries.push(query);
              } else if (performance.now() - event.timeStamp > 2000) {
                probe.filterFailures.push(`Incorrect or missing rows for: ${query}`);
              } else requestAnimationFrame(completed);
            };
            channel.port2.postMessage(0);
          });
        }
        // The message arrives after the frame that has the result of this event was produced.
        requestAnimationFrame(() => {
          const channel = new MessageChannel();
          channel.port1.onmessage = () => probe.samples.push(performance.now() - event.timeStamp);
          channel.port2.postMessage(0);
        });
      },
      { capture: true },
    );
  }
  let last = 0;
  requestAnimationFrame(function frame(now) {
    probe.frames?.push(now - last);
    last = now;
    requestAnimationFrame(frame);
  });
  document.addEventListener("securitypolicyviolation", (event) => console.error(`CSP ${event.effectiveDirective}`));
}

const round = (value: number) => Math.round(value * 10) / 10;
const percentile = (values: readonly number[], share: number) =>
  [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * share))] ?? Number.NaN;

async function measure(page: Page, cdp: CDPSession, url: string, host: string, kit: string, slowdown: number): Promise<Run> {
  // Other work on the machine takes the processor from the measured page, so a run waits for a free core.
  while (loadavg()[0]! >= cpus().length) await new Promise((resolve) => setTimeout(resolve, 5000));
  const load = round(loadavg()[0]!);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await page.goto(`${url}?kit=${kit}`);
  const opener = page.getByTestId("open");
  await opener.waitFor();
  await cdp.send("Performance.enable", { timeDomain: "threadTicks" });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: slowdown });

  const metrics = async () =>
    Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(({ name, value }) => [name, value]));
  const wait = (ms: number) => page.waitForTimeout(ms);
  async function frames(work: () => Promise<unknown>) {
    await page.evaluate(() => (window.probe.frames = []));
    const before = (await metrics())["TaskDuration"]!;
    const start = performance.now();
    await work();
    const busy = (((await metrics())["TaskDuration"]! - before) * 1000) / (performance.now() - start);
    return { busy: round(busy * 100), frames: (await page.evaluate(() => window.probe.frames!.splice(0))).slice(1).map(round) };
  }
  const latency = {} as Record<Action, number[]>;
  const cpu = {} as Record<Action, number>;
  async function inputs(action: Action, event: string, count: number, work: () => Promise<unknown>) {
    await page.evaluate((type) => Object.assign(window.probe, { event: type, samples: [] }), event);
    const before = (await metrics())["TaskDuration"]!;
    await work();
    await wait(300);
    cpu[action] = round((((await metrics())["TaskDuration"]! - before) * 1000) / count);
    latency[action] = (await page.evaluate(() => (window.probe.event = "", window.probe.samples))).map(round);
    assert.ok(latency[action].length >= count * 0.9, `${action}: ${latency[action].length} samples of ${count}`);
  }
  async function click(testID: string) {
    const box = (await page.getByTestId(testID).boundingBox())!;
    await page.mouse.click(box.x + 20, box.y + box.height / 2);
  }
  /** Uneven pauses, so the keys do not follow the frames or the updates. About 100 words per minute. */
  async function type(keys: readonly string[]) {
    for (const [index, key] of keys.entries()) {
      await page.keyboard.press(key);
      await wait(100 + ((index * 37) % 50));
    }
  }

  const empty = await frames(() => wait(1000));

  // Only the opening clicks are recorded.
  latency["open the screen"] = [];
  const opened: number[] = [];
  const coldOpen: number[] = [];
  const warmOpen: number[] = [];
  let openCpu = 0;
  for (let index = 0; index < 5; index++) {
    await inputs("open the screen", "click", 1, () => click("open").then(() => wait(700)));
    opened.push(...latency["open the screen"]);
    (index === 0 ? coldOpen : warmOpen).push(...latency["open the screen"]);
    openCpu += cpu["open the screen"];
    if (index < 4) await click("open").then(() => wait(300));
  }
  latency["open the screen"] = opened;
  cpu["open the screen"] = round(openCpu / 5); // with 10 updates after each opening
  await page.getByTestId("table").getByText("#5", { exact: true }).waitFor();
  const elements = await page.evaluate(() => document.querySelectorAll("*").length);

  const updates = await frames(() => wait(4000));

  await page.getByTestId("filter").click();
  const words = ["review", "agent", "project 12"];
  const keys = words.flatMap((word) => [...[...word].map((key) => (key === " " ? "Space" : key)), ...[...word].map(() => "Backspace")]);
  // Match title/owner independently of filterItems; updates change neither field.
  const expected: Record<string, number[]> = {};
  let query = "";
  for (const key of keys) {
    query = key === "Backspace" ? query.slice(0, -1) : query + (key === "Space" ? " " : key);
    const normalized = query.trim().toLowerCase();
    expected[query] = createItems().filter((item) => `${item.title}\n${item.owner}`.toLowerCase().includes(normalized)).map((item) => item.id);
  }
  await page.evaluate((oracle) => { window.probe.expected = oracle; }, expected);
  await inputs("type in the filter", "keydown", keys.length, () => type(keys));
  const completion = await page.evaluate(() => ({
    echo: window.probe.filterEcho, complete: window.probe.filterComplete,
    queries: window.probe.filterQueries, failures: window.probe.filterFailures,
  }));
  assert.deepEqual(completion.failures, [], "filter must paint correct rows for every latest query");
  assert.equal(completion.complete.length, keys.length, "every filter input has a completed result");
  assert.equal(await page.getByTestId("filter").inputValue(), "");

  await page.getByTestId("editor").click({ position: { x: 200, y: 100 } });
  const code = [..."const next = value + 1;"].map((key) => (key === " " ? "Space" : key));
  await inputs("type in the editor", "keydown", code.length, () => type(code));
  assert.ok(await page.getByTestId("editor").evaluate((host) => host.shadowRoot!.textContent.includes("const next = value + 1;")), "the editor has the typed text");

  await inputs("switch the theme", "click", 10, async () => {
    for (let index = 0; index < 10; index++) await click("theme").then(() => wait(310));
  });
  await inputs("collapse or expand a tree node", "click", 10, async () => {
    for (let index = 0; index < 10; index++) await click("group-0").then(() => wait(310));
  });

  const splitter = (await page.getByTestId("splitter").boundingBox())!;
  await page.mouse.move(splitter.x + 3, splitter.y + 300);
  await page.mouse.down();
  await inputs("drag the splitter", "pointermove", 60, async () => {
    for (let index = 1; index <= 60; index++) {
      await page.mouse.move(splitter.x + 3 - (index <= 30 ? index : 60 - index) * 6, splitter.y + 300);
      await wait(17);
    }
  });
  await page.mouse.up();

  const table = (await page.getByTestId("table").boundingBox())!;
  const cssRules = () => page.evaluate(() => [...document.styleSheets].reduce((total, sheet) => total + sheet.cssRules.length, 0));
  const cssRulesBeforeScroll = await cssRules();
  const scroll = await frames(() =>
    cdp.send("Input.synthesizeScrollGesture", {
      x: table.x + 200,
      y: table.y + 300,
      yDistance: -12_000,
      speed: 3000,
      gestureSourceType: "mouse",
    }),
  );
  assert.ok((await page.getByTestId("table").evaluate((element) => element.scrollTop)) > 11_000, "the table scrolled");

  const cssRulesAfterScroll = await cssRules();
  assert.equal(cssRulesAfterScroll, cssRulesBeforeScroll, "row positioning must not grow CSS rules");
  await cdp.send("HeapProfiler.collectGarbage");
  const heap = round((await metrics())["JSHeapUsedSize"]! / 1e6);
  return {
    host, kit, slowdown, load, heap, elements, latency, cpu,
    coldOpen, warmOpen, filterEcho: completion.echo.map(round), filterComplete: completion.complete.map(round),
    filterQueries: completion.queries, cssRulesBeforeScroll, cssRulesAfterScroll,
    emptyFrames: empty.frames, scrollFrames: scroll.frames, scrollBusy: scroll.busy, updateBusy: updates.busy,
  };
}

async function withHost(host: string, use: (page: Page, url: string, version: string) => Promise<void>) {
  // Another window in front of the measured one must not slow it down.
  const args = ["--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding"];
  if (process.platform === "linux") args.push("--no-sandbox"); // servers often restrict the namespaces it needs
  if (host === "electron") {
    const executablePath = createRequire(import.meta.url)("electron") as string;
    const profile = mkdtempSync(path.join(tmpdir(), "dense-screen-electron-"));
    try {
      const app = await _electron.launch({ executablePath, args: [...args, path.join(import.meta.dirname, "electron-main.mjs")],
        env: { ...process.env, DENSE_SCREEN_PROFILE: profile } });
      try {
        const version = `Electron ${await app.evaluate(() => process.versions.electron)}`;
        await use(await app.firstWindow(), "app://local/", version);
      } finally {
        await app.close();
      }
    } finally {
      rmSync(profile, { recursive: true, force: true });
    }
    return;
  }
  const server = await preview({ root: import.meta.dirname, preview: { port: 0 }, logLevel: "warn" });
  try {
    // The full browser in its headless mode, not the reduced headless shell.
    const browser = await chromium.launch({ channel: "chromium", args });
    try {
      const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
      await use(page, server.resolvedUrls!.local[0]!, `Chromium ${browser.version()}`);
    } finally {
      await browser.close();
    }
  } finally {
    await server.close();
  }
}

const [runCount = "5", ...chosen] = process.argv.slice(2);
const count = Number(runCount);
assert.ok(Number.isSafeInteger(count) && count > 0, "Run count must be a positive integer.");
const hosts = chosen.length > 0 ? chosen : ["web", "electron"];
assert.ok(hosts.every((host) => ["web", "electron"].includes(host)), "Unknown host.");
const kits = ["dom", "tamagui", "mixed"];
const runs: Run[] = [];
const results = path.join(import.meta.dirname, "results");
mkdirSync(results, { recursive: true });
for (const host of hosts) {
  await withHost(host, async (page, url, version) => {
    const graphics = await page.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl");
      const extension = gl?.getExtension("WEBGL_debug_renderer_info");
      return { renderer: extension && gl!.getParameter(extension.UNMASKED_RENDERER_WEBGL), devicePixelRatio, width: innerWidth, height: innerHeight };
    });
    const about = { date: new Date().toISOString(), cpu: cpus()[0]!.model, cores: cpus().length,
      architecture: arch(), osRelease: release(), memoryGiB: totalmem() / 2 ** 30, node: process.version, version, graphics };
    const checkpoint = (complete: boolean) => writeFileSync(path.join(results, `${process.platform}-${host}.json`),
      `${JSON.stringify({ about, complete, expectedRuns: count * 6, runs: runs.filter((run) => run.host === host) }, null, 2)}\n`);
    checkpoint(false);
    const errors: string[] = [];
    page.on("pageerror", (error) => { errors.push(error.message); });
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.addInitScript(installProbe);
    const cdp = await page.context().newCDPSession(page);
    // The variants alternate, so a change of the load of the machine reaches both.
    for (let index = 0; index < count; index++) {
      for (const slowdown of [SLOWDOWN, 1]) {
        for (const kit of [...kits.slice(index % 3), ...kits.slice(0, index % 3)]) {
          console.log(`${host} run ${index + 1}/${count}, ${kit}, ${slowdown}x`);
          const sample = await measure(page, cdp, url, host, kit, slowdown);
          assert.deepEqual(errors, [], "the renderer failed during measurement");
          runs.push(sample);
          checkpoint(false);
        }
      }
    }
    checkpoint(true);
  });
}

for (const host of hosts) {
  for (const slowdown of [SLOWDOWN, 1]) {
    const of = (kit: string) => runs.filter((run) => run.host === host && run.kit === kit && run.slowdown === slowdown);
    const rows: [string, (runs: Run[]) => number, number | undefined][] = [
      ...(Object.entries(latencyLimits) as [Action, number][]).flatMap(([action, limit]): [string, (runs: Run[]) => number, number | undefined][] => [
        [`${action}, p95 ms`, (list) => percentile(list.flatMap((run) => run.latency[action]), 0.95), limit],
        [`${action}, median ms`, (list) => percentile(list.flatMap((run) => run.latency[action]), 0.5), undefined],
        [`${action}, CPU ms per input`, (list) => percentile(list.map((run) => run.cpu[action]), 0.5), undefined],
      ]),
      ["filter echo, p95 ms", (list) => percentile(list.flatMap((run) => run.filterEcho), 0.95), 50],
      ["filter correct rows, p95 ms", (list) => percentile(list.flatMap((run) => run.filterComplete), 0.95), 50],
      ["first open after navigation, p95 ms", (list) => percentile(list.flatMap((run) => run.coldOpen), 0.95), 200],
      ["subsequent open, p95 ms", (list) => percentile(list.flatMap((run) => run.warmOpen), 0.95), 200],
      ["scroll, p95 frame, ms", (list) => percentile(list.flatMap((run) => run.scrollFrames), 0.95), scrollLimits["p95 frame, ms"]],
      [
        "scroll, frames over 50 ms, %",
        (list) => {
          const frames = list.flatMap((run) => run.scrollFrames);
          return (frames.filter((frame) => frame > 50).length / frames.length) * 100;
        },
        scrollLimits["frames over 50 ms, %"],
      ],
      ["scroll, main thread busy, %", (list) => percentile(list.map((run) => run.scrollBusy), 0.5), undefined],
      ["updates, main thread busy, %", (list) => percentile(list.map((run) => run.updateBusy), 0.5), updateLimit],
      ["empty page, p95 frame, ms", (list) => percentile(list.flatMap((run) => run.emptyFrames), 0.95), undefined],
      ["heap, MB", (list) => percentile(list.map((run) => run.heap), 0.5), undefined],
      ["elements", (list) => percentile(list.map((run) => run.elements), 0.5), undefined],
      ["load of the machine", (list) => percentile(list.map((run) => run.load), 0.5), undefined],
    ];
    console.log(`\n${host}, CPU slowed down ${slowdown}x\n\n| | Limit | DOM | Tamagui | Rows on DOM |\n| --- | ---: | ---: | ---: | ---: |`);
    for (const [name, value, limit] of rows) {
      // Bold is over the limit.
      const cells = kits.map((kit) => value(of(kit))).map((number) => (limit !== undefined && number > limit ? `**${round(number)}**` : round(number)));
      console.log(`| ${name} | ${limit ?? ""} | ${cells.join(" | ")} |`);
    }
  }
}
