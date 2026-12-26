// The built compact fixture in the shared Electron shell of this repository, with its default policy.
import {
  createAppWindow,
  registerAppScheme,
  serveApp,
} from "../../../electron-shell/dist/index.js";
import { app } from "electron";

registerAppScheme();

async function start() {
  await app.whenReady();
  serveApp({ root: process.env.FIXTURE_ROOT });
  // The probe waits for this load, because a second navigation during it aborts one of the two.
  globalThis.windowLoaded = createAppWindow({ width: 900, height: 700 });
  await globalThis.windowLoaded;
}

start().catch((error) => {
  console.error(error);
  app.exit(1);
});
