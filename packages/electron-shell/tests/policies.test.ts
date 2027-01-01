import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { createContentPolicy } from "../dist/content-policy.js";
import { createPermissionRule } from "../dist/permissions.js";
import { isExternalLink, isLocalDownload, isLocalUrl, resolveRoute } from "../dist/routes.js";
import { secureWindowOptions } from "../dist/window-options.js";

void test("only the exact local origin is local", () => {
  assert.equal(isLocalUrl("app://local/settings"), true);
  for (const url of [
    "https://local/",
    "app://remote/",
    "app://local.example.com/",
    "app://local:42/",
    "app://user@local/",
    "app://:pw@local/",
    "blob:app://local/id",
    "javascript:alert(1)",
    "file:///etc/hosts",
    "",
  ]) {
    assert.equal(isLocalUrl(url), false, url);
  }
});

void test("rejects encoded traversal, separators and malformed paths", () => {
  for (const pathname of [
    "%2e%2e%2fsecret",
    "a%2f..%2fb",
    "%5csecret",
    "a%00b",
    "%zz",
    "C:/secret",
    "c%3a%2fsecret",
    "/C:secret",
  ]) {
    assert.deepEqual(resolveRoute(`app://local/${pathname}`, true), { kind: "reject" }, pathname);
  }
});

const hash = (text: string) => `'sha256-${createHash("sha256").update(text).digest("base64")}'`;

void test("the content policy is exactly the expected one", () => {
  const expected = (style = "", connect = "") =>
    `default-src 'self'; script-src 'self'; style-src 'self' ${hash("")}${style}; ` +
    `img-src 'self' data:; font-src 'self'; connect-src 'self'${connect}; object-src 'none'; ` +
    "base-uri 'none'; frame-src 'none'; frame-ancestors 'none'; form-action 'none'";
  const policy = createContentPolicy();
  assert.equal(policy(), expected());
  assert.equal(policy("<style>p{}</style>"), expected(` ${hash("p{}")}`));
  assert.equal(policy('<STYLE media="all">p{}</Style >'), expected(` ${hash("p{}")}`));
  // Browsers hash the parsed text, where every line break is a single LF.
  assert.equal(policy("<style>a{}\r\nb{}\rc{}</style>"), expected(` ${hash("a{}\nb{}\nc{}")}`));
  assert.equal(
    createContentPolicy({
      connectSrc: ["https://api.example.com", "wss://live.example.com:8443"],
    })(),
    expected("", " https://api.example.com wss://live.example.com:8443"),
  );
  assert.equal(
    createContentPolicy({ connectSrc: ["ws://127.0.0.1:4100", "http://127.0.0.1:4100"] })(),
    expected("", " ws://127.0.0.1:4100 http://127.0.0.1:4100"),
  );
  // Each option opens one thing and nothing else.
  assert.equal(
    createContentPolicy({ blobImages: true })(),
    expected().replace("img-src 'self' data:", "img-src 'self' data: blob:"),
  );
  assert.equal(
    createContentPolicy({ webAssembly: true })(),
    expected().replace("script-src 'self'", "script-src 'self' 'wasm-unsafe-eval'"),
  );
  assert.equal(
    createContentPolicy({ blobImages: false, webAssembly: "no" as never })(),
    expected(),
  );
});

void test("only https links without credentials go to the system browser", () => {
  assert.equal(isExternalLink("https://example.com/a?b#c"), true);
  for (const url of [
    "http://example.com/",
    "file:///Applications/Calculator.app",
    "mailto:a@example.com",
    "smb://example.com/share",
    "javascript:alert(1)",
    "app://local/",
    "blob:https://example.com/id",
    "https://example.com@evil.example/",
    "https:",
    "",
  ]) {
    assert.equal(isExternalLink(url), false, url);
  }
});

void test("pages may save only local and generated files", () => {
  for (const url of ["app://local/a.pdf", "blob:app://local/id", "data:text/plain,x"]) {
    assert.equal(isLocalDownload([url]), true, url);
  }
  for (const url of ["https://example.com/a", "blob:https://example.com/id", "file:///etc/hosts"]) {
    assert.equal(isLocalDownload([url]), false, url);
    assert.equal(isLocalDownload([url, "app://local/a"]), false, url);
  }
  assert.equal(isLocalDownload([]), false);
});

void test("connectSrc accepts exact secure origins only", () => {
  for (const value of [
    "*",
    "https:",
    "https://*",
    "https://*.example.com",
    "https://api.example.com:*",
    "http://api.example.com",
    "ws://api.example.com",
    "http://127.0.0.1",
    "ws://127.0.0.1:*",
    "http://127.0.0.1:80",
    "ws://127.0.0.1:4100/path",
    "ws://127.0.0.2:4100",
    "ws://127.0.0.1.example.com:4100",
    "ws://localhost:4100",
    "ws://0.0.0.0:4100",
    "ws://[::1]:4100",
    "http://2130706433:4100",
    "data:",
    "'unsafe-inline'",
    "'unsafe-eval'",
    "https://a.example.com 'unsafe-eval'",
    "https://a.example.com;script-src",
    "https://a.example.com'",
    "https://a.example.com\n",
    "https://user@a.example.com",
    "https://a.example.com/path",
    "https://a.example.com?q",
    "https://a.example.com:443",
    "https://A.example.com",
    "",
  ]) {
    assert.throws(() => createContentPolicy({ connectSrc: [value] }), TypeError, value);
  }
  // Callers without type checking must not smuggle in objects that change after validation.
  assert.throws(
    () => createContentPolicy({ connectSrc: [["https://a.example.com"]] as never }),
    TypeError,
  );
  assert.throws(
    () => createContentPolicy({ connectSrc: "https://a.example.com" as never }),
    TypeError,
  );
});

void test("later changes to the caller's origin list do not reach the policy", () => {
  const origins = ["https://api.example.com"];
  const policy = createContentPolicy({ connectSrc: origins });
  origins.push("*");
  assert.doesNotMatch(policy(), /\*/u);
});

void test("permissions are refused unless granted to the local page", () => {
  assert.equal(createPermissionRule()("notifications", "app://local/"), false);
  const rule = createPermissionRule(["notifications"]);
  assert.equal(rule("notifications", "app://local/"), true);
  assert.equal(rule("notifications", "https://example.com/"), false);
  assert.equal(rule("media", "app://local/"), false);
  for (const permission of ["openExternal", "media", "hid", "*"]) {
    assert.throws(() => createPermissionRule([permission as never]), TypeError, permission);
  }
});

void test("persistent storage is opt-in and limited to the exact app origin", () => {
  assert.equal(createPermissionRule()("persistent-storage", "app://local/"), false);
  const rule = createPermissionRule(["persistent-storage"]);
  assert.equal(rule("persistent-storage", "app://local/"), true);
  for (const origin of ["https://local/", "app://remote/", "app://local.example/", ""]) {
    assert.equal(rule("persistent-storage", origin), false, origin);
  }
  assert.equal(rule("notifications", "app://local/"), false);
  assert.equal(rule("media", "app://local/"), false);
});

void test("window security cannot be weakened", () => {
  const secure = {
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    webSecurity: true,
    webviewTag: false,
  };
  assert.deepEqual(secureWindowOptions(), { webPreferences: secure });
  assert.deepEqual(
    secureWindowOptions({ width: 900, webPreferences: { preload: "/app/preload.cjs" } }),
    { width: 900, webPreferences: { preload: "/app/preload.cjs", ...secure } },
  );
  for (const preferences of [
    { sandbox: false },
    { contextIsolation: false },
    { nodeIntegration: true },
    { nodeIntegrationInWorker: true },
    { webSecurity: false },
    { webviewTag: true },
    { allowRunningInsecureContent: true },
    { enableBlinkFeatures: "Any" },
    { partition: "persist:other" },
    { session: {} },
  ]) {
    assert.throws(
      () => secureWindowOptions({ webPreferences: preferences as never }),
      TypeError,
      JSON.stringify(preferences),
    );
  }
  assert.throws(() => secureWindowOptions({ webContents: {} } as never), TypeError);
});
