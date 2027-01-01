# Changelog

While the version is `0.x`, a breaking change is a minor release with a
migration note here.

## 0.2.2

Added:

- The optional `persistent-storage` permission for the local application origin.
  It remains refused unless the application explicitly lists it.

## 0.2.1

Fixed:

- A range request for a file that cannot be opened is a 404, like a request without a
  range. Before, it was a 206 that broke off.
- `createAppWindow` rejects when loading fails after the page refused to close in
  `beforeunload`. Before, it returned `undefined`, as if the window had been closed.

## 0.2.0

Breaking change:

- `createAppWindow` returns `BrowserWindow | undefined`. It is `undefined` when the
  window was closed before the page loaded. Before, the promise was rejected, and
  the documented `catch` ended the application with "Startup failed".
  **Migration:** if you use the returned window, check it first:
  `const window = await createAppWindow(); if (!window) return;`

Fixed:

- `<audio>` and `<video>` load from `app://local` and can be sought.
- A root whose `index.html` cannot be served, for example a link to a file outside,
  rejects instead of showing an empty window.
- `.wasm`, audio and video files have their content type.
- The README says that `style` attributes are refused.

Added, all off by default:

- `openExternalLinks` for `createAppWindow`: `https` links that ask for a new window
  open in the default browser.
- `blobImages` and `webAssembly` for `serveApp`.
- `connectSrc` accepts `http` and `ws` on `127.0.0.1` with a port.

## 0.1.0

First version, extracted from the desktop host of the TypeScript frontend
template.

Changes for an application that replaces its own copy of that code:

- Browser permissions are refused by default. List the needed ones in
  `permissions`.
- Pages cannot save files from foreign addresses.
- Extra connection origins go to `connectSrc` instead of an edited policy. Other
  resources still load only from the app.
- Only `preload`, `devTools` and `spellcheck` can be set in `webPreferences`.
- The policy also forbids embedding (`frame-ancestors 'none'`) and is sent with
  error responses.
- `serveApp` throws if `root` is relative or has no `index.html`.
- The package is ESM. The main process entry should be ESM too.
