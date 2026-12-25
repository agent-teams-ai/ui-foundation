import path from "node:path";

export const appScheme = "app";
export const appUrl = `${appScheme}://local/`;

export type Route = { kind: "asset"; relativePath: string; fallback: boolean } | { kind: "reject" };

export function isLocalUrl(input: string): boolean {
  try {
    const url = new URL(input);
    return (
      url.protocol === `${appScheme}:` &&
      url.hostname === "local" &&
      !url.port &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

/** The address the system browser may get. Credentials can disguise the host, so they are refused. */
export function isExternalLink(input: string): boolean {
  if (!URL.canParse(input)) {
    return false;
  }
  const { protocol, username, password } = new URL(input);
  return protocol === "https:" && !username && !password;
}

/** A download may only save the application's own files or data the page generated itself. */
export function isLocalDownload(urlChain: readonly string[]): boolean {
  return (
    urlChain.length > 0 &&
    urlChain.every((url) => url.startsWith("data:") || isLocalUrl(url.replace(/^blob:/u, "")))
  );
}

/**
 * Decodes the path once and refuses names that could change the directory, including Windows drive
 * letters. Reading the asset separately proves that it stays inside the root.
 */
export function resolveRoute(input: string, documentRequest: boolean): Route {
  if (!isLocalUrl(input)) {
    return { kind: "reject" };
  }
  try {
    const pathname = decodeURIComponent(new URL(input).pathname);
    if (
      pathname.includes("\\") ||
      pathname.includes("\0") ||
      pathname.split("/").some((part) => part === ".." || part === ".")
    ) {
      return { kind: "reject" };
    }
    const relativePath = pathname.replace(/^\/+/, "") || "index.html";
    if (/^[a-z]:/iu.test(relativePath)) {
      return { kind: "reject" };
    }
    return {
      kind: "asset",
      relativePath,
      fallback: documentRequest && !path.posix.extname(relativePath),
    };
  } catch {
    return { kind: "reject" };
  }
}
