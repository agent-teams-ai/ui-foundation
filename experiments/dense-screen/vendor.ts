// Builds both UI packages of this commit and copies what their archives contain to `vendor`.
import { execFileSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";
import path from "node:path";

const packages = path.resolve(import.meta.dirname, "../../packages");
const pnpm = (name: string, ...args: string[]) =>
  execFileSync("pnpm", args, { cwd: path.join(packages, name), stdio: "inherit" });

rmSync(path.join(import.meta.dirname, "vendor"), { recursive: true, force: true });
for (const name of ["theme", "ui-tamagui", "electron-shell"]) {
  pnpm(name, "install", "--frozen-lockfile", "--ignore-scripts");
  pnpm(name, "build");
  if (name === "electron-shell") continue; // imported from its place, as in its own checks
  for (const file of ["dist", "package.json"]) {
    cpSync(path.join(packages, name, file), path.join(import.meta.dirname, "vendor", name, file), { recursive: true });
  }
}
