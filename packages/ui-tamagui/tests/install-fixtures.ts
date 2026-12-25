// Packs both UI packages, installs the same archives in the fixtures, each with its own lock file,
// and builds the fixtures.
// Usage: node tests/install-fixtures.ts [compact] [touch] ; UPDATE_LOCK=1 rewrites the lock files.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const packages = path.resolve(import.meta.dirname, "../..");
const run = (cwd: string, command: string, args: string[]) =>
  execFileSync(command, args, { cwd, stdio: ["ignore", "pipe", "inherit"], encoding: "utf8" });
const names = process.argv.slice(2);
const work = mkdtempSync(path.join(tmpdir(), "ui-archives-"));
try {
  const archives = { "ui-theme": "theme", "ui-tamagui": "ui-tamagui" };
  const packed = Object.entries(archives).map(([name, directory]) => {
    const cwd = path.join(packages, directory);
    run(cwd, "pnpm", ["build"]);
    const { filename } = JSON.parse(run(cwd, "pnpm", ["pack", "--json", "--pack-destination", work])) as { filename: string };
    console.log(`${path.basename(filename)} sha256 ${createHash("sha256").update(readFileSync(filename)).digest("hex")}`);
    return { name, filename };
  });
  for (const fixture of names.length > 0 ? names : ["compact", "touch"]) {
    const cwd = path.join(packages, "../fixtures", fixture);
    // The unpacked archive instead of the file itself: its checksum would change the lock on each build.
    for (const { name, filename } of packed) {
      const target = path.join(cwd, "vendor", name);
      rmSync(target, { recursive: true, force: true });
      mkdirSync(target, { recursive: true });
      run(cwd, "tar", ["xzf", filename, "-C", target, "--strip-components", "1"]);
    }
    // An existing installation would keep the previous copy.
    rmSync(path.join(cwd, "node_modules"), { recursive: true, force: true });
    run(cwd, "pnpm", ["install", process.env["UPDATE_LOCK"] ? "--no-frozen-lockfile" : "--frozen-lockfile", "--ignore-scripts"]);
    run(cwd, "pnpm", ["typecheck"]);
    run(cwd, "pnpm", ["build"]);
    console.log(`installed and built fixtures/${fixture}`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
