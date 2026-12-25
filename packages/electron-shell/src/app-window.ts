import { BrowserWindow } from "electron";
import { appUrl, isLocalUrl } from "./routes.js";
import { secureWindowOptions, type AppWindowOptions } from "./window-options.js";

/** Opens the served application. Foreign navigation, redirects and new windows are refused. */
export async function createAppWindow(options?: AppWindowOptions): Promise<BrowserWindow> {
  const window = new BrowserWindow(secureWindowOptions(options));
  const { webContents } = window;
  webContents.setWindowOpenHandler(() => ({ action: "deny" }));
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
  try {
    await window.loadURL(appUrl);
  } catch (error) {
    window.destroy();
    throw error;
  }
  return window;
}
