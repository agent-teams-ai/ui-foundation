import { execFileSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";
import path from "node:path";

export const run = (cwd: string, command: string, args: string[]) =>
  execFileSync(command, args, { cwd, stdio: ["ignore", "pipe", "inherit"], encoding: "utf8" });

/** Installs the unpacked UI packages in the fixtures, each with its own lock file, and builds the fixtures. */
export function installFixtures(
  unpacked: Readonly<Record<"ui-theme" | "ui-tamagui", string>>,
  fixtures: readonly string[] = ["compact", "touch"],
): void {
  for (const fixture of fixtures) {
    const cwd = path.resolve(import.meta.dirname, "../../../fixtures", fixture);
    // The unpacked archive instead of the file itself: its checksum would change the lock on each build.
    rmSync(path.join(cwd, "vendor"), { recursive: true, force: true });
    for (const [name, directory] of Object.entries(unpacked)) {
      cpSync(directory, path.join(cwd, "vendor", name), { recursive: true });
    }
    // An existing installation would keep the previous copy.
    rmSync(path.join(cwd, "node_modules"), { recursive: true, force: true });
    run(cwd, "pnpm", [
      "install",
      (process.env["UPDATE_LOCK"] ?? "") === "" ? "--frozen-lockfile" : "--no-frozen-lockfile",
      "--ignore-scripts",
    ]);
    run(cwd, "pnpm", ["typecheck"]);
    run(cwd, "pnpm", ["build"]);
    console.log(`installed and built fixtures/${fixture}`);
  }
}
