// Packs both UI packages and installs the same archives in the fixtures.
// Usage: node tests/install-fixtures.ts [compact] [touch] ; UPDATE_LOCK=1 rewrites the lock files.
// CHECKED_ARCHIVE_DIR keeps the archives for a release.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { installFixtures, run } from "./fixtures.ts";

const packages = path.resolve(import.meta.dirname, "../..");
const names = process.argv.slice(2);
const work = mkdtempSync(path.join(tmpdir(), "ui-archives-"));

/** Packs one package and returns the directory with the content of the archive. */
function pack(name: string, directory: string): string {
  const cwd = path.join(packages, directory);
  run(cwd, "pnpm", ["build"]);
  const { filename } = JSON.parse(
    run(cwd, "pnpm", ["pack", "--json", "--pack-destination", work]),
  ) as { filename: string };
  const bytes = readFileSync(filename);
  console.log(
    `${path.basename(filename)} sha256 ${createHash("sha256").update(bytes).digest("hex")}`,
  );
  const keep = process.env["CHECKED_ARCHIVE_DIR"];
  if (keep !== undefined && keep !== "") {
    const kept = path.join(keep, path.basename(filename));
    // The theme has its own check, which keeps its archive first. Both checks must be about the same bytes.
    if (existsSync(kept)) {
      assert.ok(readFileSync(kept).equals(bytes), `${kept} has other content`);
    }
    mkdirSync(keep, { recursive: true });
    cpSync(filename, kept);
  }
  const unpacked = path.join(work, name);
  mkdirSync(unpacked);
  run(cwd, "tar", ["xzf", filename, "-C", unpacked, "--strip-components", "1"]);
  return unpacked;
}

try {
  const unpacked = {
    "ui-theme": pack("ui-theme", "theme"),
    "ui-tamagui": pack("ui-tamagui", "ui-tamagui"),
  };
  installFixtures(unpacked, names.length > 0 ? names : undefined);
} finally {
  rmSync(work, { recursive: true, force: true });
}
