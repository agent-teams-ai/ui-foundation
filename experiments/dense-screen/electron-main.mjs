// The production build in the shared Electron shell, with its strict content policy.
import path from "node:path";
import { app } from "electron";
import { createAppWindow, registerAppScheme, serveApp } from "../../packages/electron-shell/dist/index.js";

registerAppScheme();
await app.whenReady();
serveApp({ root: path.join(import.meta.dirname, "dist") });
const window = await createAppWindow({ width: 1600, height: 1000, useContentSize: true, show: false });
window?.showInactive();
