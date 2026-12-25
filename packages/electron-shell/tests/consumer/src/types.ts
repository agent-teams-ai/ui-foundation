// Compiled, never executed: unsafe options must not type-check for a consumer.
import { createAppWindow, serveApp } from "@agent-teams/electron-shell";
// @ts-expect-error internal modules are not exported
import type {} from "@agent-teams/electron-shell/dist/window-options.js";

export function rejected(): void {
  // @ts-expect-error the sandbox is fixed
  void createAppWindow({ webPreferences: { sandbox: false } });
  // @ts-expect-error context isolation is fixed
  void createAppWindow({ webPreferences: { contextIsolation: false } });
  // @ts-expect-error Node integration is fixed
  void createAppWindow({ webPreferences: { nodeIntegration: true } });
  // @ts-expect-error external protocols cannot be granted
  serveApp({ root: "/app", permissions: ["openExternal"] });
  // @ts-expect-error there is no way to replace the policy
  serveApp({ root: "/app", contentSecurityPolicy: "default-src *" });
}

export function accepted(): void {
  serveApp({ root: "/app", connectSrc: undefined, permissions: undefined });
  void createAppWindow({ width: 900, webPreferences: { preload: "/app/preload.cjs" } });
}
