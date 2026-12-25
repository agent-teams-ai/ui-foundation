// Builds the installed theme and components for a server and renders them in Node, without a DOM.
// Usage: node server-render.ts
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import { shared } from "./vite.config.ts";

const { input: _pages, ...options } = shared;
await build({
  ...options,
  configFile: false,
  logLevel: "error",
  build: { ssr: "server-entry.tsx", outDir: "dist-server" },
  // The renderer is bundled with its browser aliases; React stays the installed copy.
  ssr: { noExternal: true, external: ["react", "react-dom"] },
});
interface ServerEntry {
  readonly renderPage: (props: { readonly heading: string; readonly initialTheme: "fixtureLight" | "fixtureDark" }) => string;
  readonly renderInvalidField: () => string;
}
const { renderPage, renderInvalidField } = (await import(pathToFileURL("dist-server/server-entry.js").href)) as ServerEntry;
assert.equal(typeof document, "undefined");

// Requests share the modules, so one request's theme must not reach the next.
const first = { initialTheme: "fixtureDark", heading: "First request" } as const;
const dark = renderPage(first);
const light = renderPage({ initialTheme: "fixtureLight", heading: "Second request" });
assert.match(dark, /First request/);
assert.match(dark, /t_fixtureDark/);
assert.doesNotMatch(dark, /t_fixtureLight/);
assert.match(light, /Second request/);
assert.match(light, /t_fixtureLight/);
assert.doesNotMatch(light, /t_fixtureDark|First request/);
assert.equal(renderPage(first), dark);
// The closed dialog renders its trigger only.
assert.match(dark, /Open editor/);
assert.doesNotMatch(dark, /role="dialog"/);

const field = renderInvalidField();
const input = /<input[^>]*>/.exec(field)?.[0] ?? "";
assert.match(input, /aria-label="Name"/);
assert.match(input, /aria-invalid="true"/);
const description = /aria-describedby="([^"]+)"/.exec(input)?.[1];
assert.ok(description && field.includes(`id="${description}"`), "the error is linked in the server markup");
console.log(JSON.stringify({ host: "node", version: process.version, themeAndComponents: "PASS", independentRequests: "PASS", linkedError: "PASS" }));
