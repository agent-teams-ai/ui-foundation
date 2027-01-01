// A real Electron main process that installs the packed archive and checks it from the inside.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { rename, symlink, unlink } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { createAppWindow, registerAppScheme, serveApp } from "@agent-teams/electron-shell";
import {
  app,
  BrowserWindow,
  shell,
  type DownloadItem,
  type Event,
  type WebContents,
} from "electron";

/** "defaults" passes only the root, "configured" also uses every product option. */
const configured = process.env["SHELL_CASE"] === "configured";
const reopened = process.env["SHELL_REOPEN"] === "1";
const profile = process.env["SHELL_TEST_PROFILE"];
assert.ok(profile !== undefined && path.isAbsolute(profile));
mkdirSync(path.join(profile, "sessions"), { recursive: true });
app.setPath("userData", profile);
app.setPath("sessionData", path.join(profile, "sessions"));
const allowedOrigin = "https://allowed.invalid";

/** The local service of a product. The port is known before the policy is built. */
let localOrigin = "";
const localRequests: (string | undefined)[] = [];
/** Replaces the system browser, which must not open during a check. */
const opened: string[] = [];
shell.openExternal = (url) => {
  opened.push(url);
  return Promise.resolve();
};

registerAppScheme();
// Chromium suspends media in a window that another application covers.
app.commandLine.appendSwitch("disable-backgrounding-occluded-windows");
// Without a listener Electron quits when a check closes its window.
app.on("window-all-closed", () => {});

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
  await run(
    `document.body.setAttribute("onclick", "globalThis.handlerRan = true"); document.body.click()`,
  );
  assert.equal(await run("globalThis.handlerRan"), undefined, "inline handler is refused");
  await run(`{
    const style = document.createElement("style");
    style.textContent = "body { color: rgb(9, 9, 9) }";
    document.head.append(style);
  }`);
  assert.equal(
    await run("getComputedStyle(document.body).color"),
    "rgb(1, 2, 3)",
    "new style is refused",
  );

  // The policy allows packaged style elements, not style attributes. Trusted scripts can set properties.
  const styled = "getComputedStyle(document.getElementById('styled')).color";
  assert.equal(await run(styled), "rgb(1, 2, 3)", "a style attribute is refused");
  await run("document.getElementById('styled').style.color = 'rgb(7, 8, 9)'");
  assert.equal(await run(styled), "rgb(7, 8, 9)", "a style property set by a script works");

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

  assert.deepEqual(
    await violations(`await fetch("${localOrigin}/").then((response) => response.text())`),
    configured ? [] : ["connect-src"],
  );
  assert.deepEqual(
    await violations(`await new Promise((resolve) => {
      new WebSocket("${localOrigin.replace("http", "ws")}/socket").onerror = resolve;
    })`),
    configured ? [] : ["connect-src"],
  );
  assert.deepEqual(localRequests, configured ? ["app://local", "app://local"] : []);
  assert.deepEqual(
    await violations(`{
      const canvas = document.createElement("canvas");
      const blob = await new Promise((resolve) => canvas.toBlob(resolve));
      const image = new Image();
      image.src = URL.createObjectURL(blob);
      await image.decode();
      globalThis.blobWidth = image.naturalWidth;
    }`),
    configured ? [] : ["img-src"],
  );
  assert.equal(await run("globalThis.blobWidth"), configured ? 300 : undefined, "blob image");
  assert.deepEqual(
    await violations(`{
      await WebAssembly.compile(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]));
      globalThis.wasmRan = true;
    }`),
    configured ? [] : ["script-src"],
  );
  assert.equal(await run("globalThis.wasmRan"), configured ? true : undefined, "WebAssembly");

  // Loading needs the stream privilege, seeking needs range responses.
  assert.deepEqual(
    await run(`(async () => {
      const audio = new Audio("/silence.wav");
      const event = (name) => new Promise((resolve, reject) => {
        audio.addEventListener(name, resolve, { once: true });
        audio.addEventListener("error", () => reject(new Error(audio.error?.message)), { once: true });
        setTimeout(() => reject(new Error("No " + name)), 10_000);
      });
      audio.preload = "auto";
      await event("canplay");
      const positions = [audio.duration];
      for (const time of [45, 5, 59, 30]) {
        const seeked = event("seeked");
        audio.currentTime = time;
        await seeked;
        positions.push(audio.currentTime);
      }
      return positions;
    })()`),
    [60, 45, 5, 59, 30],
    "media loads and seeks",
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
  // Electron's permission check already reports the configured grant before persist().
  assert.equal(await run("navigator.storage.persisted()"), configured);
  assert.equal(await run("navigator.storage.persist()"), configured);
  assert.equal(await run("navigator.storage.persisted()"), configured);
  if (configured) {
    const stored = await run(`(async () => {
      const request = indexedDB.open("shell-persistence-probe", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("values");
      const database = await new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        return await new Promise((resolve, reject) => {
          const tx = database.transaction("values", "readwrite");
          const store = tx.objectStore("values");
          const read = store.get("sentinel");
          let value;
          read.onsuccess = () => {
            value = read.result ?? null;
            store.put("retained", "sentinel");
          };
          tx.oncomplete = () => resolve(value);
          tx.onabort = tx.onerror = () => reject(tx.error);
        });
      } finally { database.close(); }
    })()`);
    assert.equal(stored, reopened ? "retained" : null, "IndexedDB survives a profile restart");
  }
  assert.equal(
    await run(
      `navigator.mediaDevices.getUserMedia({ audio: true }).then(() => "granted", ({ name }) => name)`,
    ),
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
  const timer = setTimeout(() => {
    reject(new Error("No download started"));
  }, 15_000);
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
    contents.executeJavaScript(
      `{
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob(["generated"]));
      link.download = "generated.txt";
      link.click();
    }`,
      true,
    ),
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
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const foreign = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    // The server is reachable, so an empty request list proves that the shell stopped the page.
    assert.equal(
      await contents.executeJavaScript(`window.open("${foreign}/open") === null`, true),
      true,
    );
    await contents.executeJavaScript(`location.assign("${foreign}/assign"); undefined`, true);
    await delay(500);
    await contents.executeJavaScript(
      `{
      const link = document.createElement("a");
      link.href = "${foreign}/link";
      link.target = "_blank";
      document.body.append(link);
      link.click();
    }`,
      true,
    );
    await delay(500);
    assert.deepEqual(requests, []);
    assert.equal(contents.getURL(), "app://local/");
    assert.equal(BrowserWindow.getAllWindows().length, 1);

    await checkDownloads(contents, foreign);
    requests.length = 0;

    await contents.loadURL("app://local/settings");
    assert.equal(await contents.executeJavaScript("globalThis.moduleRan"), true, "route fallback");

    await contents.loadURL(`${foreign}/redirect`).catch(() => {});
    await delay(500);
    assert.deepEqual(requests, ["/redirect"], "a foreign redirect is not followed");
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

/** Links that ask for a new window. `window.open` calls the same handler as a click with target="_blank". */
async function checkExternalLinks(contents: WebContents, allowed: boolean): Promise<void> {
  opened.length = 0;
  const windows = BrowserWindow.getAllWindows().length;
  for (const url of [
    "https://docs.example.com/a?b=1",
    "http://docs.example.com/",
    "file:///etc/hosts",
    "mailto:a@example.com",
    "app://local/",
  ]) {
    await contents.executeJavaScript(`window.open(${JSON.stringify(url)}); undefined`, true);
  }
  await delay(300);
  assert.deepEqual(opened, allowed ? ["https://docs.example.com/a?b=1"] : []);
  assert.equal(BrowserWindow.getAllWindows().length, windows, "no window opens in the application");
}

/** A person can close the window at any moment, and a broken page must not leave an empty window. */
async function checkOpening(root: string): Promise<void> {
  for (const leave of ["close", "destroy"] as const) {
    const opening = createAppWindow();
    BrowserWindow.getAllWindows()[0]?.[leave]();
    assert.equal(await opening, undefined, `${leave} during loading is not a failure`);
  }
  if (!configured) {
    const page = path.join(root, "index.html");
    await rename(page, `${page}.kept`);
    await symlink(path.join(import.meta.dirname, "../package.json"), page);
    await assert.rejects(createAppWindow(), /answered 404/u);
    await unlink(page);
    await rename(`${page}.kept`, page);
  }
  assert.equal(BrowserWindow.getAllWindows().length, 0);
}

async function startLocalService(): Promise<void> {
  const service = createServer((request, response) => {
    localRequests.push(request.headers.origin);
    response.setHeader("Access-Control-Allow-Origin", "app://local");
    response.end("local");
  });
  service.on("upgrade", (request, socket) => {
    localRequests.push(request.headers.origin);
    socket.destroy();
  });
  await new Promise<void>((resolve) => {
    service.listen(0, "127.0.0.1", resolve);
  });
  localOrigin = `http://127.0.0.1:${(service.address() as AddressInfo).port}`;
}

async function start(): Promise<void> {
  await app.whenReady();
  await startLocalService();
  assert.throws(() => serveApp({ root: "relative" }), TypeError);
  assert.throws(() => serveApp({ root: import.meta.dirname }), TypeError, "no index.html");
  const root = path.join(import.meta.dirname, "../web");
  serveApp(
    configured
      ? {
          root,
          connectSrc: [allowedOrigin, localOrigin, localOrigin.replace("http", "ws")],
          permissions: ["notifications", "persistent-storage"],
          blobImages: true,
          webAssembly: true,
        }
      : { root },
  );
  await assert.rejects(createAppWindow({ webPreferences: { sandbox: false } as never }), TypeError);
  assert.equal(BrowserWindow.getAllWindows().length, 0);
  await checkOpening(root);
  const preload = path.join(import.meta.dirname, "../preload.cjs");
  const window = await createAppWindow({
    x: 0,
    y: 0,
    width: 640,
    height: 480,
    ...(configured
      ? { openExternalLinks: true, webPreferences: { preload, devTools: false, spellcheck: false } }
      : {}),
  });
  assert.ok(window);
  await checkPage(window.webContents);
  await checkExternalLinks(window.webContents, configured);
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
