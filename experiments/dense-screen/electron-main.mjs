// The production build in the shared Electron shell, with its strict content policy.
import path from "node:path";
import { app } from "electron";
import { createAppWindow, registerAppScheme, serveApp } from "../../packages/electron-shell/dist/index.js";

const profile = process.env.DENSE_SCREEN_PROFILE;
if (!profile || !path.isAbsolute(profile)) throw new Error("The measurement requires its isolated profile.");
app.setPath("userData", profile);
app.setPath("sessionData", profile);
registerAppScheme();

// Not at the top level: Electron is ready only after this module has been evaluated.
async function start() {
  await app.whenReady();
  serveApp({ root: path.join(import.meta.dirname, "dist") });
  const window = await createAppWindow({ width: 1600, height: 1000, useContentSize: true, show: false });
  window?.showInactive();
}

start().catch((error) => {
  console.error(error);
  app.exit(1);
});
