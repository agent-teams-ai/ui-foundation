import { once } from "node:events";
import { createReadStream } from "node:fs";
import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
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
  ".wasm": "application/wasm",
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".opus": "audio/ogg",
  ".wav": "audio/wav",
  ".flac": "audio/flac",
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
async function resolveAsset(root: string, relativePath: string): Promise<string> {
  const realRoot = await realpath(root);
  const requested = path.resolve(realRoot, relativePath);
  assertInside(realRoot, requested);
  const target = await realpath(requested);
  assertInside(realRoot, target);
  return target;
}

/** One byte range, inclusive. `undefined` means that the header is ignored and the whole file is sent. */
function parseRange(
  header: string | null,
  size: number,
): { start: number; end: number } | "unsatisfiable" | undefined {
  const [, first = "", last = ""] = /^bytes=(\d*)-(\d*)$/u.exec(header ?? "") ?? [];
  if (!first && !last) {
    return undefined;
  }
  if (first && last && Number(first) > Number(last)) {
    return undefined;
  }
  const start = first ? Number(first) : Math.max(0, size - Number(last));
  const end = first && last ? Math.min(Number(last), size - 1) : size - 1;
  return start > end ? "unsatisfiable" : { start, end };
}

export function createAssetHandler(
  root: string,
  contentPolicy: (html?: string) => string,
): (request: Request) => Promise<Response> {
  const refuse = (status: number, headers: Record<string, string> = {}) =>
    new Response(null, {
      status,
      headers: { ...headers, "Content-Security-Policy": contentPolicy() },
    });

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
    const respond = async (name: string): Promise<Response> => {
      const target = await resolveAsset(root, name);
      const extension = path.extname(name).toLowerCase();
      const headers = {
        "Content-Type": contentTypes[extension] ?? "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
      };
      if (extension === ".html") {
        const html = await readFile(target);
        return new Response(new Uint8Array(html), {
          headers: { ...headers, "Content-Security-Policy": contentPolicy(html.toString("utf8")) },
        });
      }
      const common = {
        ...headers,
        "Accept-Ranges": "bytes",
        "Content-Security-Policy": contentPolicy(),
      };
      if (request.headers.has("range")) {
        const file = await stat(target);
        const range = file.isFile()
          ? parseRange(request.headers.get("range"), file.size)
          : undefined;
        if (range === "unsatisfiable") {
          return refuse(416, { "Content-Range": `bytes */${file.size}` });
        }
        if (range) {
          // Media players ask for "the rest of the file" on every seek, so it is not read into memory.
          const stream = createReadStream(target, range);
          // A file that cannot be opened must be a 404 like without a range, not a 206 that breaks off.
          await once(stream, "open");
          return new Response(Readable.toWeb(stream) as ReadableStream<Uint8Array>, {
            status: 206,
            headers: {
              ...common,
              "Content-Length": String(range.end - range.start + 1),
              "Content-Range": `bytes ${range.start}-${range.end}/${file.size}`,
            },
          });
        }
      }
      return new Response(new Uint8Array(await readFile(target)), { headers: common });
    };
    try {
      return await respond(route.relativePath);
    } catch (error) {
      if (!route.fallback || (error as NodeJS.ErrnoException).code !== "ENOENT") {
        return refuse(404);
      }
      return respond("index.html").catch(() => refuse(404));
    }
  };
}
