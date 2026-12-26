import { BrowserWindow, shell } from "electron";
import { appUrl, isExternalLink, isLocalUrl } from "./routes.js";
import { secureWindowOptions, type AppWindowOptions } from "./window-options.js";

/**
 * Opens the served application. Foreign navigation, redirects and new windows are refused.
 * Returns `undefined` when the window was closed before the page loaded, which is not a failure.
 */
export async function createAppWindow(
  options: AppWindowOptions = {},
): Promise<BrowserWindow | undefined> {
  const { openExternalLinks, ...windowOptions } = options;
  const window = new BrowserWindow(secureWindowOptions(windowOptions));
  const { webContents } = window;
  webContents.setWindowOpenHandler(({ url }) => {
    if (openExternalLinks === true && isExternalLink(url)) {
      shell.openExternal(url).catch((error: unknown) => {
        console.error("Could not open an external link", error);
      });
    }
    return { action: "deny" };
  });
  webContents.on("will-navigate", (event) => {
    if (!isLocalUrl(event.url)) {
      event.preventDefault();
    }
  });
  webContents.on("will-redirect", (event) => {
    if (!isLocalUrl(event.url)) {
      event.preventDefault();
    }
  });
  // Closing stops the load, and that rejection arrives before the window counts as destroyed.
  const load = { closing: false };
  window.on("close", (event) => {
    load.closing = !event.defaultPrevented;
  });
  // The page can still refuse to close in `beforeunload`. A later failure is then a real one.
  webContents.on("will-prevent-unload", (event) => {
    load.closing = event.defaultPrevented;
  });
  // An error response still counts as a loaded page for `loadURL`.
  let status = 200;
  webContents.once("did-navigate", (_event, _url, code) => {
    status = code;
  });
  try {
    await window.loadURL(appUrl);
    if (status >= 400) {
      throw new Error(
        `${appUrl} answered ${status}. index.html must be a readable file inside root`,
      );
    }
  } catch (error) {
    const closed = load.closing || window.isDestroyed();
    window.destroy();
    if (closed) {
      return undefined;
    }
    throw error;
  }
  return window;
}
