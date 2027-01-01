# @agent-teams/electron-shell

Serves a built web app in Electron over `app://local/` with a strict Content
Security Policy, and opens it in a locked-down window. It has no runtime
dependencies. Electron 45 is the only peer.

## Quick start

```sh
npm install --save-exact @agent-teams/electron-shell
npm install --save-dev electron@45
```

`main.ts`, compiled as ESM:

```ts
import path from "node:path";
import { createAppWindow, registerAppScheme, serveApp } from "@agent-teams/electron-shell";
import { app, BrowserWindow } from "electron";

registerAppScheme(); // before the application is ready

function fail(error: unknown): void {
  console.error("Startup failed", error);
  app.exit(1);
}

async function start(): Promise<void> {
  await app.whenReady();
  serveApp({ root: path.join(import.meta.dirname, "../web") });
  await createAppWindow({ width: 1200, height: 800 });
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createAppWindow({ width: 1200, height: 800 }).catch(fail);
    }
  });
}

start().catch(fail);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
```

## API

| Export                      | Purpose                                                                                                                                                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `registerAppScheme()`       | Registers `app://`. Call it once while the main module loads. Electron keeps only one such registration, so do not call `protocol.registerSchemesAsPrivileged` elsewhere                                    |
| `serveApp(options)`         | Serves files and sets the policy and permission rules on the default session. Call it once after the application is ready and before the first window                                                       |
| `createAppWindow(options?)` | Opens `app://local/` and returns the `BrowserWindow`, or `undefined` if the window was closed before the page loaded. If loading fails or `index.html` cannot be served, it destroys the window and rejects |

`serveApp` options:

| Option        | Default  | Meaning                                                                                                                                                                                                                                                                                                                                              |
| ------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `root`        | required | Absolute directory with `index.html`, which must not be a link to a file outside. The page can read every file in it, so keep only the web build there                                                                                                                                                                                               |
| `connectSrc`  | none     | Exact `https` and `wss` origins, for example `https://api.example.com`. Paths, wildcards, default ports and other schemes are refused. For a [local service](#local-services) also `http` and `ws` on `127.0.0.1` with a port. An `https` server must allow the `app://local` origin through CORS, a `wss` server receives it in the `Origin` header |
| `blobImages`  | `false`  | The page can show images it made itself, for example a preview from `URL.createObjectURL(file)`                                                                                                                                                                                                                                                      |
| `webAssembly` | `false`  | The page can compile WebAssembly (`'wasm-unsafe-eval'`). JavaScript `eval` stays refused                                                                                                                                                                                                                                                             |
| `permissions` | none     | Any of `clipboard-read`, `clipboard-sanitized-write`, `fullscreen`, `notifications`, `persistent-storage`                                                                                                                                                                                                                                            |

`createAppWindow` takes the usual `BrowserWindow` options. In `webPreferences`
only `preload`, `devTools` and `spellcheck` are accepted. Invalid options throw
a `TypeError`. One option is added:

| Option              | Default | Meaning                                                                                                                                                                                                                          |
| ------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `openExternalLinks` | `false` | A link with `target="_blank"` or a `window.open` call opens an `https` address in the default browser. Other schemes and addresses with a user name or password are ignored. An ordinary link to another site still does nothing |

With `openExternalLinks` any script of the page can open any `https` address, also
without a click. Leave it off if the page shows content you do not trust.

`persistent-storage` lets the local page ask Chromium to protect its origin's
storage from automatic eviction under storage pressure. It is off by default;
grant it only when the application needs it. The permission applies to every
script on the origin. It does not isolate plugins or guarantee recovery after
process failure, profile deletion or disk loss. The application owns its data
identity, backup and recovery policy.

### Local services

A page can talk to a service on the same computer when its exact origin is in
`connectSrc`, for example `ws://127.0.0.1:4100`. Only the address `127.0.0.1` is
accepted, not `localhost`, IPv6 or a wildcard port. If the port is chosen at
startup, start the service before `serveApp`.

Other programs and sites can reach such a port too, so the service must check that
`Origin` is `app://local` and require a secret, for example one passed through the
preload script. Use IPC when the page only needs the main process.

## What is enforced

- **Files:** requests cannot leave `root` through `..`, encoded separators,
  absolute paths or symbolic links. Only `GET` on `app://local` is answered. A
  missing file is a 404. Only page routes without an extension fall back to
  `index.html`. Range requests are answered, so audio and video can be sought.
- **Content policy:** scripts, styles, fonts, audio and video come from the app
  itself, and connections go only to it and to `connectSrc`. Inline scripts and
  `eval` are refused. `<style>` elements work only if they are part of the packaged
  HTML. `style` attributes in HTML are refused, also in the packaged one; a script
  can set `element.style.color` and other properties. Frames, plugins and form
  submissions are off.
- **Window:** `sandbox`, `contextIsolation` and `webSecurity` are on, Node
  integration and `<webview>` are off, and no option changes that.
- **Navigation:** the page cannot navigate to another origin, follow a redirect
  there or open a window. `openExternalLinks` only passes `https` links to the
  default browser.
- **Downloads:** a page can save only files from `app://local` and data it
  generated itself. A foreign file is not saved, but its server still receives
  the request, for example after Alt+click on a link. The main process can
  download with `session.downloadURL`.
- **Permissions:** everything not listed in `permissions` is refused. Electron
  itself would grant every request.

These rules cover windows made by `createAppWindow` in the default session. The
returned `BrowserWindow` is a normal Electron object: calling
`setWindowOpenHandler` or the session permission setters again replaces the
rules, so the product must not do that.

The policy does not limit WebRTC: `connect-src` does not apply to it, so page
scripts can reach other hosts through `RTCPeerConnection`. Treat the packaged
scripts as trusted code.

IPC, preload code, menus, keys, updates, signing, Electron fuses and the
application lifecycle stay with the product.

## Development

Run from this directory with the Node version from the repository root. The
package has its own lock file.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm sdk:check
pnpm sdk:pack
```

`sdk:check` runs the types, the tests, and the packed archive in a disposable
project with real Electron. The first run downloads Electron and needs a
desktop session.

## Adoption record

The package follows the [Universal SDK standard](https://github.com/agent-teams-ai/.github/blob/main/docs/universal-sdk-standard.md),
profile E (embedded library).

- **Public contract:** the single root entry point. ESM with type declarations.
- **Checked:** macOS arm64, Electron 45.8.2. An unpacked application directory
  with default options and an `app.asar` archive with every option set, both using
  the packed library. Seeking is checked with a WAV file. MP4 and WebM video were
  checked by hand.
- **Persistent-storage candidate:** on `da72640`, the packed consumer passed on
  macOS arm64 with default denial, explicit grant and IndexedDB data across a
  process restart. A separate frontend TEST checkout installed the same checked
  archive and exercised default denial and opt-in on hosted Linux and Windows.
  This does not exercise storage-pressure eviction, a signed artifact or the
  product live-update Host.
- **Not checked:** a packaged, signed or notarized application, the full packed
  suite on Windows or Linux, macOS on Intel, other Electron versions, and a grant
  of every separate permission.
- **Status:** published on npm. Not yet used by a product.
