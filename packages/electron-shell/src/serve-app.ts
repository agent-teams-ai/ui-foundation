import { protocol, session, type WebContents } from "electron";
import { existsSync } from "node:fs";
import path from "node:path";
import { createAssetHandler } from "./asset-handler.js";
import { createContentPolicy } from "./content-policy.js";
import { createPermissionRule, type AppPermission } from "./permissions.js";
import { appScheme, isLocalDownload } from "./routes.js";

export interface ServeAppOptions {
  /** Absolute path of the built web app. Every file inside is readable by the page. */
  readonly root: string;
  /** Exact https and wss origins the page may connect to. None by default. */
  readonly connectSrc?: readonly string[] | undefined;
  /** Browser permissions granted to the page. None by default. */
  readonly permissions?: readonly AppPermission[] | undefined;
}

/** Call once while the main module loads, before the application is ready. */
export function registerAppScheme(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: appScheme, privileges: { standard: true, secure: true, supportFetchAPI: true } },
  ]);
}

/** Call once after the application is ready and before the first window. */
export function serveApp(options: ServeAppOptions): void {
  const { root } = options;
  if (!path.isAbsolute(root) || !existsSync(path.join(root, "index.html"))) {
    throw new TypeError(`root must be an absolute directory with index.html, received ${JSON.stringify(root)}`);
  }
  const handler = createAssetHandler(root, createContentPolicy(options.connectSrc));
  const isGranted = createPermissionRule(options.permissions);

  const { defaultSession } = session;
  // Throws on a second call, before the permission rules of the first one are replaced.
  defaultSession.protocol.handle(appScheme, handler);
  defaultSession.setPermissionRequestHandler((_contents, permission, callback, details) => {
    callback(isGranted(permission, details.requestingUrl));
  });
  defaultSession.setPermissionCheckHandler((_contents, permission, requestingOrigin) =>
    isGranted(permission, requestingOrigin),
  );
  defaultSession.on("will-download", (event, item, contents: WebContents | undefined) => {
    // Downloads without contents were started by the main process itself, not by a page.
    if (contents && !isLocalDownload(item.getURLChain())) {
      event.preventDefault();
    }
  });
}
