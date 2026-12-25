// Packs the library, installs the archive into a disposable project and runs it in real Electron.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createPackage, listPackage } from "@electron/asar";

const library = path.dirname(import.meta.dirname);
const manifest = JSON.parse(await readFile(path.join(library, "package.json"), "utf8")) as {
  name: string;
  devDependencies: Record<string, string>;
};
const work = await realpath(await mkdtemp(path.join(tmpdir(), "electron-shell-consumer-")));
const run = (cwd: string, command: string, args: string[], env: Record<string, string> = {}) =>
  execFileSync(command, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ["ignore", "pipe", "inherit"],
    encoding: "utf8",
    timeout: 300_000,
  });

try {
  const [archive] = JSON.parse(
    run(library, "npm", ["pack", "--ignore-scripts", "--json", "--pack-destination", work]),
  ) as [{ filename: string; integrity: string; files: { path: string }[] }];
  const unexpected = archive.files
    .map((file) => file.path)
    .filter((file) => !/^(?:dist\/[a-z-]+(?:\.d\.ts|\.js)|package\.json|README\.md|CHANGELOG\.md|LICENSE)$/u.test(file));
  assert.deepEqual(unexpected, [], "the archive contains only the library");
  for (const required of ["README.md", "CHANGELOG.md", "LICENSE", "dist/index.js", "dist/index.d.ts"]) {
    assert.ok(archive.files.some((file) => file.path === required), `${required} is packed`);
  }

  const consumer = path.join(work, "consumer");
  await cp(path.join(import.meta.dirname, "consumer"), consumer, { recursive: true });
  // The documented quick start must compile for a consumer.
  const example = /```ts\n([\s\S]*?)```/u.exec(await readFile(path.join(library, "README.md"), "utf8"));
  assert.ok(example?.[1], "README has a quick start");
  await writeFile(path.join(consumer, "src/quick-start.ts"), example[1]);
  // Windows line endings must not break the hash of a packaged inline style.
  const page = path.join(consumer, "web/index.html");
  await writeFile(page, (await readFile(page, "utf8")).replace(/\r?\n/gu, "\r\n"));
  const tools = ["electron", "typescript", "@types/node"].map(
    (name) => `${name}@${manifest.devDependencies[name]}`,
  );
  run(consumer, "npm", [
    "install", "--ignore-scripts", "--no-audit", "--no-fund", "--save-exact",
    path.join(work, archive.filename), ...tools,
  ]);
  run(consumer, "npx", ["--no-install", "tsc"]);
  run(consumer, "npx", ["--no-install", "install-electron"]);
  const distribution = path.join(consumer, "node_modules/electron");
  const electron = path.join(
    distribution,
    "dist",
    (await readFile(path.join(distribution, "path.txt"), "utf8")).trim(),
  );

  // Electron resolves files inside asar archives through patched fs functions, so check both layouts.
  const staged = path.join(work, "staged");
  for (const entry of ["package.json", "preload.cjs", "dist", "web", `node_modules/${manifest.name}`]) {
    await cp(path.join(consumer, entry), path.join(staged, entry), { recursive: true });
  }
  const asar = path.join(work, "app.asar");
  await createPackage(staged, asar);
  assert.ok(listPackage(asar, { isPack: false }).length > 0);

  await writeFile(path.join(work, "secret.txt"), "secret");
  await symlink(path.join(work, "secret.txt"), path.join(consumer, "web/outside.txt"));
  process.stdout.write(
    run(work, electron, [consumer], { SHELL_CASE: "defaults", SHELL_SYMLINK: "outside.txt" }),
  );
  process.stdout.write(run(work, electron, [asar], { SHELL_CASE: "configured" }));
  console.log(`PASS packed archive ${archive.filename} ${archive.integrity}`);
} finally {
  await rm(work, { recursive: true, force: true });
}
