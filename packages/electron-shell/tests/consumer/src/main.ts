// A real Electron main process that installs the packed archive and checks it from the inside.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { createAppWindow, registerAppScheme, serveApp } from "@agent-teams/electron-shell";
import { app, BrowserWindow, type DownloadItem, type Event, type WebContents } from "electron";

/** "defaults" passes only the root, "configured" also uses every product option. */
const configured = process.env["SHELL_CASE"] === "configured";
const allowedOrigin = "https://allowed.invalid";

registerAppScheme();

async function checkPage(contents: WebContents): Promise<void> {
  const run = (code: string): Promise<unknown> => contents.executeJavaScript(code, true);

  assert.equal(contents.getURL(), "app://local/");
  assert.equal(await run("isSecureContext && globalThis.moduleRan"), true, "module script runs");
  assert.equal(await run("getComputedStyle(document.body).color"), "rgb(1, 2, 3)");
  assert.equal(await run("typeof require + typeof process"), "undefinedundefined");

  assert.equal(await run("globalThis.preloadLeak"), undefined, "preload stays isolated");
  if (configured) {
    assert.deepEqual(await run("globalThis.bridge"), { sandboxed: true }, "preload runs sandboxed");
  }

  assert.equal(await run("globalThis.inlineScriptRan"), undefined, "inline script is refused");
  assert.equal(await run("globalThis.evalRan"), false, "eval is refused");
  // executeJavaScript itself may bypass the policy, so a page event handler proves the refusal.
  await run(`document.body.setAttribute("onclick", "globalThis.handlerRan = true"); document.body.click()`);
  assert.equal(await run("globalThis.handlerRan"), undefined, "inline handler is refused");
  await run(`{
    const style = document.createElement("style");
    style.textContent = "body { color: rgb(9, 9, 9) }";
    document.head.append(style);
  }`);
  assert.equal(await run("getComputedStyle(document.body).color"), "rgb(1, 2, 3)", "new style is refused");

  /** Runs the code and reports which directives refused something. */
  const violations = (code: string) =>
    run(`(async () => {
      const seen = [];
      const listen = (event) => seen.push(event.effectiveDirective);
      document.addEventListener("securitypolicyviolation", listen);
      try { ${code} } catch {}
      await new Promise((resolve) => setTimeout(resolve, 300));
      document.removeEventListener("securitypolicyviolation", listen);
      return seen;
    })()`);
  assert.deepEqual(await violations(`await fetch("https://foreign.invalid/")`), ["connect-src"]);
  assert.deepEqual(
    await violations(`await fetch("${allowedOrigin}/")`),
    configured ? [] : ["connect-src"],
  );
  assert.deepEqual(
    await violations(`{
      const frame = document.createElement("iframe");
      frame.src = "https://foreign.invalid/";
      document.body.append(frame);
    }`),
    ["frame-src"],
  );

  const status = (url: string) => run(`fetch(${JSON.stringify(url)}).then(({ status }) => status)`);
  assert.equal(await status("/page.js"), 200);
  assert.equal(await status("/missing.js"), 404);
  assert.equal(await status("/%2e%2e%2fpackage.json"), 400);
  assert.equal(await status("/..%5cpackage.json"), 400);
  if (process.env["SHELL_SYMLINK"]) {
    assert.equal(await status(`/${process.env["SHELL_SYMLINK"]}`), 404, "link outside the root");
  }

  const permission = (name: string) =>
    run(`navigator.permissions.query({ name: "${name}" }).then(({ state }) => state)`);
  assert.equal(await permission("notifications"), configured ? "granted" : "denied");
  assert.equal(await run("Notification.requestPermission()"), configured ? "granted" : "denied");
  assert.equal(await permission("geolocation"), "denied");
  assert.equal(
    await run(`navigator.mediaDevices.getUserMedia({ audio: true }).then(() => "granted", ({ name }) => name)`),
    "NotAllowedError",
  );
}

/** Performs the action and returns the resulting download with the decision of the shell. */
async function downloadAfter(contents: WebContents, action: () => Promise<void>) {
  const { promise, resolve, reject } = Promise.withResolvers<{ url: string; blocked: boolean }>();
  contents.session.once("will-download", (event: Event, item: DownloadItem) => {
    resolve({ url: item.getURL(), blocked: event.defaultPrevented });
    event.preventDefault();
  });
  const timer = setTimeout(() => reject(new Error("No download started")), 15_000);
  try {
    await action();
    return await promise;
  } finally {
    clearTimeout(timer);
  }
}

async function checkDownloads(contents: WebContents, foreign: string): Promise<void> {
  // Alt+click saves a link without any navigation event. Only trusted input triggers it.
  await contents.executeJavaScript(`{
    const link = document.createElement("a");
    link.href = "${foreign}/download";
    link.style.cssText = "position: fixed; inset: 0; display: block";
    document.body.replaceChildren(link);
  }`);
  await delay(500);
  const click = { x: 50, y: 50, button: "left", clickCount: 1 } as const;
  assert.deepEqual(
    await downloadAfter(contents, async () => {
      contents.sendInputEvent({ ...click, modifiers: ["alt"], type: "mouseDown" });
      contents.sendInputEvent({ ...click, modifiers: ["alt"], type: "mouseUp" });
    }),
    { url: `${foreign}/download`, blocked: true },
  );
  const generated = await downloadAfter(contents, () =>
    contents.executeJavaScript(`{
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob(["generated"]));
      link.download = "generated.txt";
      link.click();
    }`, true),
  );
  assert.match(generated.url, /^blob:app:\/\/local\//u);
  assert.equal(generated.blocked, false, "generated files can be saved");
}

async function checkNavigation(contents: WebContents): Promise<void> {
  const requests: string[] = [];
  const server = createServer((request, response) => {
    requests.push(request.url ?? "");
    if (request.url === "/redirect") {
      response.writeHead(302, { location: "/target" });
    }
    response.end("foreign");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const foreign = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    // The server is reachable, so an empty request list proves that the shell stopped the page.
    assert.equal(
      await contents.executeJavaScript(`window.open("${foreign}/open") === null`, true),
      true,
    );
    await contents.executeJavaScript(`location.assign("${foreign}/assign"); undefined`, true);
    await delay(500);
    await contents.executeJavaScript(`{
      const link = document.createElement("a");
      link.href = "${foreign}/link";
      link.target = "_blank";
      document.body.append(link);
      link.click();
    }`, true);
    await delay(500);
    assert.deepEqual(requests, []);
    assert.equal(contents.getURL(), "app://local/");
    assert.equal(BrowserWindow.getAllWindows().length, 1);

    await checkDownloads(contents, foreign);
    requests.length = 0;

    await contents.loadURL("app://local/settings");
    assert.equal(await contents.executeJavaScript("globalThis.moduleRan"), true, "route fallback");

    await contents.loadURL(`${foreign}/redirect`).catch(() => undefined);
    await delay(500);
    assert.deepEqual(requests, ["/redirect"], "a foreign redirect is not followed");
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

async function start(): Promise<void> {
  await app.whenReady();
  assert.throws(() => serveApp({ root: "relative" }), TypeError);
  assert.throws(() => serveApp({ root: import.meta.dirname }), TypeError, "no index.html");
  const root = path.join(import.meta.dirname, "../web");
  serveApp(
    configured ? { root, connectSrc: [allowedOrigin], permissions: ["notifications"] } : { root },
  );
  await assert.rejects(createAppWindow({ webPreferences: { sandbox: false } as never }), TypeError);
  assert.equal(BrowserWindow.getAllWindows().length, 0);
  const preload = path.join(import.meta.dirname, "../preload.cjs");
  const window = await createAppWindow({
    x: 0,
    y: 0,
    width: 640,
    height: 480,
    ...(configured ? { webPreferences: { preload, devTools: false, spellcheck: false } } : {}),
  });
  await checkPage(window.webContents);
  await checkNavigation(window.webContents);
  console.log(
    `PASS electron ${process.versions.electron} ${process.platform}-${process.arch} ${process.env["SHELL_CASE"]} ${app.getAppPath().endsWith(".asar") ? "asar" : "directory"}`,
  );
  app.exit(0);
}

void start().catch((error: unknown) => {
  console.error(error);
  app.exit(1);
});
