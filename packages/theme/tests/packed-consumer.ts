// Packs the library, installs the archive into a copy of fixtures/theme-only and runs it without React.
// CHECKED_ARCHIVE_DIR keeps the checked archive. After a release, the version on npm is checked instead:
//   node tests/packed-consumer.ts <name@version> <integrity>
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFile,
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout } from "node:timers/promises";

const library = path.dirname(import.meta.dirname);
const work = await realpath(await mkdtemp(path.join(tmpdir(), "ui-theme-consumer-")));
const run = (cwd: string, command: string, args: string[]) =>
  execFileSync(command, args, {
    cwd,
    stdio: ["ignore", "pipe", "inherit"],
    encoding: "utf8",
    timeout: 120_000,
  });

/** Returns what to install and its expected integrity. */
async function packLibrary(): Promise<[specifier: string, integrity: string]> {
  // The same packer as `sdk:pack`, so the checked archive has the released content.
  const archive = JSON.parse(
    run(library, "pnpm", ["pack", "--json", "--pack-destination", work]),
  ) as {
    filename: string;
    files: { path: string }[];
  };
  assert.deepEqual(archive.files.map((file) => file.path).toSorted(), [
    "CHANGELOG.md",
    "LICENSE",
    "README.md",
    ...["contrast", "dtcg", "index", "theme"].flatMap((name) => [
      `dist/${name}.d.ts`,
      `dist/${name}.js`,
    ]),
    "package.json",
  ]);
  const digest = createHash("sha512")
    .update(await readFile(archive.filename))
    .digest("base64");
  return [archive.filename, `sha512-${digest}`];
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
  await cp(path.join(library, "../../fixtures/theme-only"), consumer, { recursive: true });
  // The documented examples must compile for a consumer.
  const readme = await readFile(path.join(library, "README.md"), "utf8");
  const examples = [...readme.matchAll(/```ts\n([\s\S]*?)```/gu)].map(([, code]) => code!);
  assert.ok(examples.length > 0, "README has examples");
  for (const [index, code] of examples.entries()) {
    await writeFile(path.join(consumer, `src/readme-${index}.ts`), code);
  }
  // The archive is installed offline: it has no dependencies to download.
  const install = () =>
    run(consumer, "npm", [
      "install",
      published === undefined ? "--offline" : "--prefer-online",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      specifier,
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
    lock.packages["node_modules/@agent-teams/ui-theme"]?.integrity,
    integrity,
    "the expected bytes are installed",
  );
  const modules = path.join(consumer, "node_modules");
  const installed = (await readdir(modules)).filter((name) => !name.startsWith("."));
  assert.deepEqual(installed, ["@agent-teams"], "nothing else is installed");
  assert.deepEqual(await readdir(path.join(modules, "@agent-teams")), ["ui-theme"]);

  const compiler = path.join(library, "node_modules/typescript/bin/tsc");
  run(consumer, process.execPath, [compiler, "-p", "tsconfig.json"]);
  // Vite and Metro projects resolve types the bundler way.
  run(consumer, process.execPath, [
    compiler,
    "-p",
    "tsconfig.json",
    "--noEmit",
    "--module",
    "esnext",
    "--moduleResolution",
    "bundler",
  ]);
  process.stdout.write(run(consumer, process.execPath, ["dist/main.js"]));
  const keep = process.env["CHECKED_ARCHIVE_DIR"];
  if (keep !== undefined && keep !== "" && published === undefined) {
    await mkdir(keep, { recursive: true });
    await copyFile(specifier, path.join(keep, path.basename(specifier)));
  }
  console.log(`PASS ${path.basename(specifier)} ${integrity}`);
} finally {
  await rm(work, { recursive: true, force: true });
}
