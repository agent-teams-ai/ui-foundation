// Packs the library, installs the archive into a copy of fixtures/theme-only and runs it without React.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, mkdtemp, readdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const library = path.dirname(import.meta.dirname);
const work = await realpath(await mkdtemp(path.join(tmpdir(), "ui-theme-consumer-")));
const run = (cwd: string, command: string, args: string[]) =>
  execFileSync(command, args, { cwd, stdio: ["ignore", "pipe", "inherit"], encoding: "utf8", timeout: 120_000 });

try {
  // The same packer as `sdk:pack`, so the checked archive has the released content.
  const archive = JSON.parse(run(library, "pnpm", ["pack", "--json", "--pack-destination", work])) as {
    filename: string;
    files: { path: string }[];
  };
  assert.deepEqual(archive.files.map((file) => file.path).sort(), [
    "CHANGELOG.md",
    "LICENSE",
    "README.md",
    ...["contrast", "dtcg", "index", "theme"].flatMap((name) => [`dist/${name}.d.ts`, `dist/${name}.js`]),
    "package.json",
  ]);

  const consumer = path.join(work, "consumer");
  await cp(path.join(library, "../../fixtures/theme-only"), consumer, { recursive: true });
  // The documented examples must compile for a consumer.
  const readme = await readFile(path.join(library, "README.md"), "utf8");
  const examples = [...readme.matchAll(/```ts\n([\s\S]*?)```/gu)].map(([, code]) => code!);
  assert.ok(examples.length > 0, "README has examples");
  for (const [index, code] of examples.entries()) {
    await writeFile(path.join(consumer, `src/readme-${index}.ts`), code);
  }
  // Offline: the package has no dependencies to download.
  run(consumer, "npm", [
    "install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund", archive.filename,
  ]);
  const modules = path.join(consumer, "node_modules");
  const installed = (await readdir(modules)).filter((name) => !name.startsWith("."));
  assert.deepEqual(installed, ["@agent-teams"], "nothing else is installed");
  assert.deepEqual(await readdir(path.join(modules, "@agent-teams")), ["ui-theme"]);

  const compiler = path.join(library, "node_modules/typescript/bin/tsc");
  run(consumer, process.execPath, [compiler, "-p", "tsconfig.json"]);
  // Vite and Metro projects resolve types the bundler way.
  run(consumer, process.execPath, [
    compiler, "-p", "tsconfig.json", "--noEmit", "--module", "esnext", "--moduleResolution", "bundler",
  ]);
  process.stdout.write(run(consumer, process.execPath, ["dist/main.js"]));
  const digest = createHash("sha256").update(await readFile(archive.filename)).digest("hex");
  console.log(`PASS packed archive ${path.basename(archive.filename)} sha256 ${digest}`);
} finally {
  await rm(work, { recursive: true, force: true });
}
