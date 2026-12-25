import { createHash } from "node:crypto";

/** The HTML parser turns CRLF and CR into LF, and the browser hashes the parsed text. */
function styleHash(text: string): string {
  const parsed = text.replace(/\r\n?/gu, "\n");
  return `'sha256-${createHash("sha256").update(parsed).digest("base64")}'`;
}

/** Empty style elements stay harmless: only already trusted scripts can fill them through CSSOM. */
const emptyStyle = styleHash("");

/**
 * Accepts only what a URL parser returns unchanged as an https or wss origin. The host character
 * list matters: URL hosts may contain `*`, `;` and `'`, which would change the meaning of the policy.
 */
function assertExactOrigin(value: unknown): asserts value is string {
  if (
    typeof value !== "string" ||
    !/^(?:https|wss):\/\/[a-z0-9.-]+(?::\d+)?$/u.test(value) ||
    !URL.canParse(value) ||
    new URL(value).origin !== value
  ) {
    throw new TypeError(
      `connectSrc accepts exact https and wss origins such as "https://api.example.com", received ${JSON.stringify(value)}`,
    );
  }
}

/**
 * Validates the extra origins once and returns the policy factory. The factory allows exactly the
 * inline styles of the given packaged page. Any other style text is refused.
 */
export function createContentPolicy(connectSrc: readonly string[] = []): (html?: string) => string {
  const origins = [...connectSrc];
  origins.forEach(assertExactOrigin);
  const connect = ["'self'", ...origins].join(" ");
  return (html = "") => {
    const inlineStyles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/giu)].map((match) =>
      styleHash(match[1] ?? ""),
    );
    return [
      "default-src 'self'",
      "script-src 'self'",
      `style-src ${["'self'", emptyStyle, ...inlineStyles].join(" ")}`,
      "img-src 'self' data:",
      "font-src 'self'",
      `connect-src ${connect}`,
      "object-src 'none'",
      "base-uri 'none'",
      "frame-src 'none'",
      "frame-ancestors 'none'",
      "form-action 'none'",
    ].join("; ");
  };
}
