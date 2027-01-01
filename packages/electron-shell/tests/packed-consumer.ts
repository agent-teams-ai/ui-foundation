// Packs the library, installs the archive into a disposable project and runs it in real Electron.
// CHECKED_ARCHIVE_DIR keeps the checked archive. After a release, the version on npm is checked instead:
//   node tests/packed-consumer.ts <name@version> <integrity>
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  copyFile,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout } from "node:timers/promises";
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

/** A sound file long enough to seek in: 8-bit mono at 8000 samples per second. */
function silence(seconds: number): Buffer {
  const rate = 8000;
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + seconds * rate, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate, 28);
  header.writeUInt16LE(1, 32);
  header.writeUInt16LE(8, 34);
  header.write("data", 36);
  header.writeUInt32LE(seconds * rate, 40);
  return Buffer.concat([header, Buffer.alloc(seconds * rate, 128)]);
}

/** Returns what to install and its expected integrity. */
async function packLibrary(): Promise<[specifier: string, integrity: string]> {
  const [archive] = JSON.parse(
    run(library, "npm", ["pack", "--ignore-scripts", "--json", "--pack-destination", work]),
  ) as [{ filename: string; integrity: string; files: { path: string }[] }];
  const unexpected = archive.files
    .map((file) => file.path)
    .filter(
      (file) =>
        !/^(?:dist\/[a-z-]+(?:\.d\.ts|\.js)|package\.json|README\.md|CHANGELOG\.md|LICENSE)$/u.test(
          file,
        ),
    );
  assert.deepEqual(unexpected, [], "the archive contains only the library");
  for (const required of [
    "README.md",
    "CHANGELOG.md",
    "LICENSE",
    "dist/index.js",
    "dist/index.d.ts",
  ]) {
    assert.ok(
      archive.files.some((file) => file.path === required),
      `${required} is packed`,
    );
  }
  return [path.join(work, archive.filename), archive.integrity];
}

try {
  const [published, publishedIntegrity] = process.argv.slice(2);
  assert.equal(
    published === undefined,
    publishedIntegrity === undefined,
    "a published version needs its integrity",
  );
  const [specifier, integrity] =
    published !== undefined && publishedIntegrity !== undefined
      ? [published, publishedIntegrity]
      : await packLibrary();

  const consumer = path.join(work, "consumer");
  await cp(path.join(import.meta.dirname, "consumer"), consumer, { recursive: true });
  // The documented quick start must compile for a consumer.
  const example = /```ts\n([\s\S]*?)```/u.exec(
    await readFile(path.join(library, "README.md"), "utf8"),
  );
  const code = example?.[1];
  assert.ok(code !== undefined && code !== "", "README has a quick start");
  await writeFile(path.join(consumer, "src/quick-start.ts"), code);
  // Windows line endings must not break the hash of a packaged inline style.
  const page = path.join(consumer, "web/index.html");
  await writeFile(page, (await readFile(page, "utf8")).replace(/\r?\n/gu, "\r\n"));
  await writeFile(path.join(consumer, "web/silence.wav"), silence(60));
  const tools = ["electron", "typescript", "@types/node"].map(
    (name) => `${name}@${manifest.devDependencies[name]}`,
  );
  const install = () =>
    run(consumer, "npm", [
      "install",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      "--save-exact",
      "--prefer-online",
      specifier,
      ...tools,
    ]);
  // npm can show a new version to clients a few minutes after the upload.
  for (let attempt = 1; ; attempt += 1) {
    try {
      install();
      break;
    } catch (error) {
      if (published === undefined || attempt === 10) {
        throw error;
      }
      await setTimeout(30_000);
    }
  }
  const lock = JSON.parse(await readFile(path.join(consumer, "package-lock.json"), "utf8")) as {
    packages: Record<string, { integrity?: string }>;
  };
  assert.equal(
    lock.packages[`node_modules/${manifest.name}`]?.integrity,
    integrity,
    "the expected bytes are installed",
  );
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
  for (const entry of [
    "package.json",
    "preload.cjs",
    "dist",
    "web",
    `node_modules/${manifest.name}`,
  ]) {
    await cp(path.join(consumer, entry), path.join(staged, entry), { recursive: true });
  }
  const asar = path.join(work, "app.asar");
  await createPackage(staged, asar);
  assert.ok(listPackage(asar, { isPack: false }).length > 0);

  await writeFile(path.join(work, "secret.txt"), "secret");
  await symlink(path.join(work, "secret.txt"), path.join(consumer, "web/outside.txt"));
  const defaultsProfile = path.join(work, "profile-defaults");
  const configuredProfile = path.join(work, "profile-configured");
  await mkdir(defaultsProfile);
  await mkdir(configuredProfile);
  process.stdout.write(
    run(work, electron, [consumer], {
      SHELL_CASE: "defaults",
      SHELL_SYMLINK: "outside.txt",
      SHELL_TEST_PROFILE: defaultsProfile,
    }),
  );
  process.stdout.write(
    run(work, electron, [asar], {
      SHELL_CASE: "configured",
      SHELL_TEST_PROFILE: configuredProfile,
    }),
  );
  process.stdout.write(
    run(work, electron, [asar], {
      SHELL_CASE: "configured",
      SHELL_TEST_PROFILE: configuredProfile,
      SHELL_REOPEN: "1",
    }),
  );
  const keep = process.env["CHECKED_ARCHIVE_DIR"];
  if (keep !== undefined && keep !== "" && published === undefined) {
    await mkdir(keep, { recursive: true });
    await copyFile(specifier, path.join(keep, path.basename(specifier)));
  }
  console.log(`PASS ${path.basename(specifier)} ${integrity}`);
} finally {
  await rm(work, { recursive: true, force: true });
}
