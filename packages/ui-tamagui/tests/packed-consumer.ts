// After a release, installs the version from npm in a clean project as the README says, then repeats the
// checks of the archive with exactly that content. `sdk:check` does the same with the packed archives.
// Usage: node tests/packed-consumer.ts <name@version> <integrity>
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout } from "node:timers/promises";
import { installFixtures, run } from "./fixtures.ts";

const library = path.dirname(import.meta.dirname);
const [published, integrity] = process.argv.slice(2);
assert.ok(
  published !== undefined && integrity !== undefined,
  "Usage: packed-consumer.ts <name@version> <integrity>",
);
const manifest = JSON.parse(readFileSync(path.join(library, "package.json"), "utf8")) as {
  name: string;
  peerDependencies: Record<string, string>;
  peerDependenciesMeta: Record<string, { optional?: boolean }>;
};
const work = realpathSync(mkdtempSync(path.join(tmpdir(), "ui-tamagui-consumer-")));
try {
  const consumer = path.join(work, "consumer");
  cpSync(
    path.join(library, "../../fixtures/theme-only/package.json"),
    path.join(consumer, "package.json"),
  );
  const peers = Object.entries(manifest.peerDependencies)
    .filter(([name]) => manifest.peerDependenciesMeta[name]?.optional !== true)
    .map(([name, range]) => `${name}@${range}`);
  // npm can show a new version to clients a few minutes after the upload.
  for (let attempt = 1; ; attempt += 1) {
    try {
      run(consumer, "npm", [
        "install",
        "--ignore-scripts",
        "--no-audit",
        "--no-fund",
        "--prefer-online",
        published,
        ...peers,
      ]);
      break;
    } catch (error) {
      if (attempt === 10) {
        throw error;
      }
      await setTimeout(30_000);
    }
  }
  const lock = JSON.parse(readFileSync(path.join(consumer, "package-lock.json"), "utf8")) as {
    packages: Record<string, { integrity?: string }>;
  };
  assert.equal(
    lock.packages[`node_modules/${manifest.name}`]?.integrity,
    integrity,
    "the expected bytes are installed",
  );

  const installed = path.join(consumer, "node_modules/@agent-teams");
  installFixtures({
    "ui-theme": path.join(installed, "ui-theme"),
    "ui-tamagui": path.join(installed, "ui-tamagui"),
  });
  run(library, "pnpm", [
    "exec",
    "playwright",
    "install",
    ...((process.env["CI"] ?? "") === "" ? [] : ["--with-deps"]),
    "chromium",
    "firefox",
    "webkit",
  ]);
  process.stdout.write(
    run(library, process.execPath, [
      "--test",
      "--test-concurrency=1",
      "tests/packed.test.ts",
      "tests/web/*.test.ts",
    ]),
  );
  console.log(`PASS ${published} ${integrity}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
