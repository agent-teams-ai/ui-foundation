import assert from "node:assert/strict";
import { chmod, mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after, before } from "node:test";
import { createAssetHandler } from "../dist/asset-handler.js";
import { createContentPolicy } from "../dist/content-policy.js";

let base: string;
let handle: (request: Request) => Promise<Response>;

before(async () => {
  base = await mkdtemp(path.join(tmpdir(), "electron-shell-"));
  const root = path.join(base, "root");
  await mkdir(path.join(root, "nested"), { recursive: true });
  await mkdir(path.join(base, "root-sibling"));
  await writeFile(path.join(base, "secret.txt"), "secret");
  await writeFile(path.join(base, "root-sibling", "secret.txt"), "secret");
  await writeFile(path.join(root, "index.html"), "<style>p{}</style>home");
  await writeFile(path.join(root, "app.js"), "script");
  await writeFile(path.join(root, "nested", "space name.txt"), "inside");
  await symlink(path.join(root, "app.js"), path.join(root, "inner-link.js"));
  await symlink(path.join(base, "secret.txt"), path.join(root, "outer-link.txt"));
  await symlink(path.join(base, "root-sibling"), path.join(root, "outer-directory"), "junction");
  await symlink(path.join(base, "secret.txt"), path.join(root, "outer-route"));
  handle = createAssetHandler(root, createContentPolicy());
});
after(() => rm(base, { recursive: true, force: true }));

const get = (url: string, accept = "*/*") => handle(new Request(url, { headers: { accept } }));

void test("serves files inside the root with type, policy and nosniff", async () => {
  const response = await get("app://local/app.js");
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "script");
  assert.equal(response.headers.get("content-type"), "text/javascript; charset=utf-8");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.match(response.headers.get("content-security-policy") ?? "", /default-src 'self'/u);
  assert.equal(await (await get("app://local/nested/space%20name.txt")).text(), "inside");
  assert.equal(await (await get("app://local/inner-link.js")).text(), "script");
});

void test("a byte range returns exactly that part, from inside the root only", async () => {
  const range = (value: string, url = "app://local/app.js") =>
    handle(new Request(url, { headers: { range: value } }));
  for (const [value, body, contentRange] of [
    ["bytes=0-", "script", "bytes 0-5/6"],
    ["bytes=1-3", "cri", "bytes 1-3/6"],
    ["bytes=4-99", "pt", "bytes 4-5/6"],
    ["bytes=-2", "pt", "bytes 4-5/6"],
    ["bytes=-99", "script", "bytes 0-5/6"],
  ] as const) {
    const response = await range(value);
    assert.equal(response.status, 206, value);
    assert.equal(await response.text(), body, value);
    assert.equal(response.headers.get("content-range"), contentRange);
    assert.equal(response.headers.get("content-length"), String(body.length));
    assert.match(response.headers.get("content-security-policy") ?? "", /default-src 'self'/u);
  }
  for (const value of ["bytes=6-", "bytes=-0"]) {
    const response = await range(value);
    assert.equal(response.status, 416, value);
    assert.equal(response.headers.get("content-range"), "bytes */6");
  }
  // Malformed and multiple ranges are ignored, as HTTP allows.
  for (const value of ["bytes=-", "bytes=3-1", "bytes=0-1,3-4", "items=0-1"]) {
    const response = await range(value);
    assert.equal(response.status, 200, value);
    assert.equal(await response.text(), "script");
  }
  for (const name of [
    "outer-link.txt",
    "outer-directory/secret.txt",
    "%2e%2e%2fsecret.txt",
    "nested",
  ]) {
    assert.ok([400, 404].includes((await range("bytes=0-", `app://local/${name}`)).status), name);
  }
});

void test(
  "a file that cannot be read is a 404, with a range too",
  {
    skip: process.platform === "win32" || process.getuid?.() === 0,
  },
  async () => {
    const file = path.join(base, "root", "unreadable.wav");
    await writeFile(file, "sound");
    await chmod(file, 0o000);
    for (const headers of [{}, { range: "bytes=0-" }]) {
      assert.equal(
        (await handle(new Request("app://local/unreadable.wav", { headers }))).status,
        404,
      );
    }
  },
);

void test("returns the page for unknown document routes only", async () => {
  const page = await get("app://local/settings", "text/html");
  assert.equal(await page.text(), "<style>p{}</style>home");
  assert.equal(page.headers.get("content-type"), "text/html; charset=utf-8");
  assert.equal((await get("app://local/settings")).status, 404);
  assert.equal((await get("app://local/missing.js", "text/html")).status, 404);
});

void test("never leaves the root", async () => {
  for (const url of [
    "app://local/../secret.txt",
    "app://local/%2e%2e/secret.txt",
    "app://local/%2e%2e%2fsecret.txt",
    "app://local/..%2froot-sibling%2fsecret.txt",
    "app://local/nested%2f..%2f..%2fsecret.txt",
    "app://local/%252e%252e%252fsecret.txt",
    "app://local/..%5csecret.txt",
    "app://local/app.js%00.txt",
    "app://local/%zz",
    "app://local/C:/secret.txt",
    `app://local/${encodeURIComponent(path.join(base, "secret.txt"))}`,
    "app://local/outer-link.txt",
    "app://local/outer-directory/secret.txt",
    "app://local/outer-route",
    "app://local/nested",
  ]) {
    for (const accept of ["*/*", "text/html"]) {
      const response = await get(url, accept);
      assert.notEqual(await response.text(), "secret", url);
      // A plain ".." is already removed by the URL parser, so it can only name a file in the root.
      assert.ok([400, 404].includes(response.status), `${url} returned ${response.status}`);
    }
  }
});

void test("refuses foreign hosts and other methods", async () => {
  assert.equal((await get("app://remote/app.js")).status, 400);
  assert.equal((await get("https://local/app.js")).status, 400);
  for (const method of ["POST", "PUT", "DELETE"]) {
    assert.equal((await handle(new Request("app://local/app.js", { method }))).status, 405);
  }
});
