import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { qualifyBrowser } from "../tests/browser-cases.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const args = process.argv.slice(2);
const refresh = args.length === 1 && args[0] === "--refresh-consumer-locks";
assert.ok(args.length === 0 || refresh, "Only --refresh-consumer-locks is supported");
const manager = process.env.npm_execpath;
assert.ok(manager, "Run this qualification through the pinned pnpm script");
const execute = promisify(execFile);
async function run(program: string, arguments_: string[], cwd: string): Promise<string> {
  const result = await execute(program, arguments_, { cwd, maxBuffer: 8 * 1024 * 1024 });
  if (result.stderr) process.stderr.write(result.stderr);
  return result.stdout;
}
const pnpm = (arguments_: string[], cwd: string): Promise<string> => run(process.execPath, [manager, ...arguments_], cwd);
const temporary = await mkdtemp(join(tmpdir(), "ui-combobox-consumers-"));
const output = join(root, ".qualification");
const routes = new Map<string, { body: Buffer; type: string }>();
const server = createServer((request, response) => {
  const route = routes.get(request.url ?? "");
  if (route === undefined) {
    response.writeHead(404).end("Not found");
    return;
  }
  response.writeHead(200, { "Content-Type": route.type }).end(route.body);
});
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
try {
  assert.equal((await pnpm(["--version"], root)).trim(), "11.28.10");
  const compiler = join(root, "node_modules/typescript/bin/tsc");
  assert.equal((await run(process.execPath, [compiler, "--version"], root)).trim(), "Version 7.0.2");
  await pnpm(["pack", "--pack-destination", temporary], join(root, "fixture"));
  const packed = (await readdir(temporary)).filter((name) => name.endsWith(".tgz"));
  assert.equal(packed.length, 1, "Exactly one packed fixture is used by every Host");
  const packedName = packed[0];
  assert.ok(packedName);
  const artifact = join(temporary, "artifact.tgz");
  await copyFile(join(temporary, packedName), artifact);
  const hash = async (): Promise<string> => createHash("sha256").update(await readFile(artifact)).digest("hex");
  const archiveSha256 = await hash();
  const members = (await run("tar", ["-tzf", artifact], root)).trim().split("\n").sort();
  assert.deepEqual(members, ["package/dist/index.d.ts", "package/dist/index.js", "package/package.json"]);
  const manifest = JSON.parse(await run("tar", ["-xOf", artifact, "package/package.json"], root)) as {
    private?: boolean; name?: string; dependencies?: Record<string, string>;
  };
  assert.equal(manifest.private, true);
  assert.equal(manifest.name, "@ui-foundation-research/combobox-web-fixture");
  assert.deepEqual(manifest.dependencies, { "@zag-js/combobox": "1.49.0", "@zag-js/vanilla": "1.49.0" });
  const consumers: { host: string; archiveSha256: string; bundleBytes: number }[] = [];
  for (const host of ["catalogue", "administration"]) {
    process.stdout.write(`Qualifying independently installed Host: ${host}\n`);
    const source = join(root, "hosts", host);
    const consumer = join(temporary, "hosts", host);
    await mkdir(consumer, { recursive: true });
    for (const name of ["package.json", "index.html", "main.ts"]) await copyFile(join(source, name), join(consumer, name));
    if (refresh) {
      await pnpm(["install", "--lockfile-only", "--ignore-scripts", "--config.registry=https://registry.npmjs.org/"], consumer);
      await copyFile(join(consumer, "pnpm-lock.yaml"), join(source, "pnpm-lock.yaml"));
    } else {
      await copyFile(join(source, "pnpm-lock.yaml"), join(consumer, "pnpm-lock.yaml"));
    }
    await pnpm(["install", "--frozen-lockfile", "--ignore-scripts", "--engine-strict", "--config.registry=https://registry.npmjs.org/"], consumer);
    assert.equal(await hash(), archiveSha256, "Every installation must consume the unchanged archive");
    for (const path of ["package.json", "dist/index.js", "dist/index.d.ts"]) {
      const installed = join(consumer, "node_modules/@ui-foundation-research/combobox-web-fixture", path);
      assert.equal(await readFile(installed, "utf8"), await run("tar", ["-xOf", artifact, `package/${path}`], root),
        `${host}: the installed bytes must match the actual candidate archive, including when a package-manager store is reused`);
    }
    await writeFile(join(consumer, "tsconfig.json"), JSON.stringify({
      compilerOptions: {
        target: "ES2023", module: "NodeNext", moduleResolution: "NodeNext", lib: ["ES2023", "DOM", "DOM.Iterable"],
        types: [], strict: true, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true,
        noUnusedLocals: true, noUnusedParameters: true, noImplicitReturns: true, noFallthroughCasesInSwitch: true,
        verbatimModuleSyntax: true, skipLibCheck: false, noEmit: true,
      },
      include: ["main.ts"],
    }, null, 2));
    await run(process.execPath, [compiler, "--project", "tsconfig.json"], consumer);
    const bundle = await build({ absWorkingDir: consumer, entryPoints: ["main.ts"], outfile: "main.js", bundle: true, format: "esm", target: "es2023", metafile: true });
    const inputs = Object.keys(bundle.metafile.inputs).map((path) => resolve(consumer, path));
    assert.ok(inputs.every((path) => path.startsWith(`${consumer}/`)), "Consumer bundles must not repair imports from the source checkout or another Host");
    assert.ok(inputs.some((path) => path.includes("combobox-web-fixture")), "The installed fixture must actually be bundled");
    const javascript = await readFile(join(consumer, "main.js"));
    routes.set(`/${host}/`, { body: await readFile(join(consumer, "index.html")), type: "text/html; charset=utf-8" });
    routes.set(`/${host}/main.js`, { body: javascript, type: "text/javascript; charset=utf-8" });
    consumers.push({ host, archiveSha256, bundleBytes: javascript.byteLength });
  }
  routes.set("/administration/choices.json", {
    body: Buffer.from(JSON.stringify([{ id: "design", label: "Design" }, { id: "research", label: "Research" }])),
    type: "application/json",
  });
  await new Promise<void>((resolveListening, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolveListening);
  });
  const address = server.address();
  assert.ok(address !== null && typeof address !== "string");
  browser = await chromium.launch({ headless: true });
  const witnesses = await qualifyBrowser(browser, `http://127.0.0.1:${String(address.port)}`);
  assert.equal(await hash(), archiveSha256);
  const repository = resolve(root, "../..");
  const revision = (await run("git", ["rev-parse", "HEAD"], repository)).trim();
  const sourceState = (await run("git", ["status", "--porcelain"], repository)).trim() === "" ? "clean" : "modified";
  await mkdir(output, { recursive: true });
  const evidence = {
    scope: "private same-release Web Combobox experiment", revision, sourceState,
    runtime: process.version, pnpm: "11.28.10", typescript: "7.0.2", chromium: browser.version(),
    archiveSha256, consumers, witnesses,
    unclaimed: ["production admission", "public SPI", "native", "SSR", "manual screen-reader certification", "other browser engines", "third-party plugin isolation"],
  };
  await writeFile(join(output, "evidence.json"), `${JSON.stringify(evidence, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(evidence, null, 2)}\n`);
} finally {
  await browser?.close();
  if (server.listening) await new Promise<void>((done, reject) => server.close((error) => error ? reject(error) : done()));
  await rm(temporary, { recursive: true, force: true });
}
