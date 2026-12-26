import { createHash } from "node:crypto";

/** The HTML parser turns CRLF and CR into LF, and the browser hashes the parsed text. */
function styleHash(text: string): string {
  const parsed = text.replace(/\r\n?/gu, "\n");
  return `'sha256-${createHash("sha256").update(parsed).digest("base64")}'`;
}

/** Empty style elements stay harmless: only already trusted scripts can fill them through CSSOM. */
const emptyStyle = styleHash("");

export interface ContentPolicyOptions {
  readonly connectSrc?: readonly string[] | undefined;
  readonly blobImages?: boolean | undefined;
  readonly webAssembly?: boolean | undefined;
}

/**
 * Accepts only what a URL parser returns unchanged as an https or wss origin, or as http or ws on
 * 127.0.0.1 with a port. The host character list matters: URL hosts may contain `*`, `;` and `'`,
 * which would change the meaning of the policy.
 */
function assertExactOrigin(value: unknown): asserts value is string {
  if (
    typeof value !== "string" ||
    !/^(?:(?:https|wss):\/\/[a-z0-9.-]+(?::\d+)?|(?:http|ws):\/\/127\.0\.0\.1:\d+)$/u.test(value) ||
    !URL.canParse(value) ||
    new URL(value).origin !== value
  ) {
    throw new TypeError(
      `connectSrc accepts exact https and wss origins such as "https://api.example.com", and http and ws on 127.0.0.1 with a port, received ${JSON.stringify(value)}`,
    );
  }
}

/**
 * Validates the extra origins once and returns the policy factory. The factory allows exactly the
 * inline styles of the given packaged page. Any other style text is refused.
 */
export function createContentPolicy({
  connectSrc = [],
  blobImages,
  webAssembly,
}: ContentPolicyOptions = {}): (html?: string) => string {
  const origins = [...connectSrc];
  origins.forEach(assertExactOrigin);
  const connect = ["'self'", ...origins].join(" ");
  const scripts = webAssembly === true ? "'self' 'wasm-unsafe-eval'" : "'self'";
  const images = blobImages === true ? "'self' data: blob:" : "'self' data:";
  return (html = "") => {
    const inlineStyles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/giu)].map(
      (match) => styleHash(match[1] ?? ""),
    );
    return [
      "default-src 'self'",
      `script-src ${scripts}`,
      `style-src ${["'self'", emptyStyle, ...inlineStyles].join(" ")}`,
      `img-src ${images}`,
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
