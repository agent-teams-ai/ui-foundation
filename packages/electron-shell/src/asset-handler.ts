import { readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { resolveRoute } from "./routes.js";

const contentTypes: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

function assertInside(root: string, target: string): void {
  if (!target.startsWith(root + path.sep)) {
    throw new Error("Outside asset root");
  }
}

/**
 * Checks the boundary twice: before touching the file system, so an outside path is never looked up,
 * and after resolving symbolic links, so a link cannot lead outside the root.
 */
async function readAsset(root: string, relativePath: string): Promise<Buffer> {
  const realRoot = await realpath(root);
  const requested = path.resolve(realRoot, relativePath);
  assertInside(realRoot, requested);
  const target = await realpath(requested);
  assertInside(realRoot, target);
  return readFile(target);
}

export function createAssetHandler(
  root: string,
  contentPolicy: (html?: string) => string,
): (request: Request) => Promise<Response> {
  const refuse = (status: number) =>
    new Response(null, { status, headers: { "Content-Security-Policy": contentPolicy() } });

  return async (request) => {
    if (request.method !== "GET") {
      return refuse(405);
    }
    // Electron leaves request.destination empty here, but page navigations still accept HTML.
    const page = request.headers.get("accept")?.includes("text/html") ?? false;
    const route = resolveRoute(request.url, page);
    if (route.kind === "reject") {
      return refuse(400);
    }
    let name = route.relativePath;
    let data: Buffer;
    try {
      data = await readAsset(root, name);
    } catch (error) {
      if (!route.fallback || (error as NodeJS.ErrnoException).code !== "ENOENT") {
        return refuse(404);
      }
      name = "index.html";
      try {
        data = await readAsset(root, name);
      } catch {
        return refuse(404);
      }
    }
    const extension = path.extname(name).toLowerCase();
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": contentTypes[extension] ?? "application/octet-stream",
        "Content-Security-Policy": contentPolicy(
          extension === ".html" ? data.toString("utf8") : undefined,
        ),
        "X-Content-Type-Options": "nosniff",
      },
    });
  };
}
