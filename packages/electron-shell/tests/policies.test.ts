import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { createContentPolicy } from "../dist/content-policy.js";
import { createPermissionRule } from "../dist/permissions.js";
import { isLocalUrl, resolveRoute } from "../dist/routes.js";
import { secureWindowOptions } from "../dist/window-options.js";

void test("only the exact local origin is local", () => {
  assert.equal(isLocalUrl("app://local/settings"), true);
  for (const url of [
    "https://local/",
    "app://remote/",
    "app://local.example.com/",
    "app://local:42/",
    "app://user@local/",
    "blob:app://local/id",
    "javascript:alert(1)",
    "file:///etc/hosts",
    "",
  ]) {
    assert.equal(isLocalUrl(url), false, url);
  }
});

void test("rejects encoded traversal, separators and malformed paths", () => {
  for (const pathname of ["%2e%2e%2fsecret", "a%2f..%2fb", "%5csecret", "a%00b", "%zz"]) {
    assert.deepEqual(resolveRoute(`app://local/${pathname}`, true), { kind: "reject" }, pathname);
  }
});

void test("the content policy allows only packaged inline styles", () => {
  const policy = createContentPolicy();
  const hash = createHash("sha256").update("p{}").digest("base64");
  assert.ok(policy("<style>p{}</style>").includes(`'sha256-${hash}'`));
  assert.ok(!policy().includes(hash));
  assert.ok(policy().includes("connect-src 'self';"));
  assert.doesNotMatch(policy("<style>p{}</style>"), /unsafe|\*/u);
});

void test("connectSrc accepts exact secure origins only", () => {
  const policy = createContentPolicy(["https://api.example.com", "wss://live.example.com:8443"]);
  assert.ok(
    policy().includes("connect-src 'self' https://api.example.com wss://live.example.com:8443;"),
  );
  for (const value of [
    "*",
    "https:",
    "https://*",
    "https://*.example.com",
    "https://api.example.com:*",
    "http://api.example.com",
    "ws://api.example.com",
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
    assert.throws(() => createContentPolicy([value]), TypeError, value);
  }
  // Callers without type checking must not smuggle in objects that change after validation.
  assert.throws(() => createContentPolicy([["https://a.example.com"]] as never), TypeError);
  assert.throws(() => createContentPolicy("https://a.example.com" as never), TypeError);
});

void test("later changes to the caller's origin list do not reach the policy", () => {
  const origins = ["https://api.example.com"];
  const policy = createContentPolicy(origins);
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
