// Prepares and verifies npm releases. The central npm-publish workflow does every registry write.
//
//   node .github/scripts/release.ts prepare <directory with the archives checked in CI> <empty output directory>
//   node .github/scripts/release.ts verify <release.json>
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync } from "node:fs";
import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repository = "agent-teams-ai/ui-foundation";
const root = path.resolve(import.meta.dirname, "../..");

/**
 * Packages released together with one version, by the name of the CI workflow that checks them.
 * That workflow uploads the checked archives as the `npm-packages` artifact.
 */
const releases: Readonly<Record<string, readonly string[]>> = {
  "Electron shell": ["packages/electron-shell"],
};

export interface RegistryState {
  readonly name: string;
  readonly version: string;
  /** Integrity of the archive checked in CI. */
  readonly integrity: string;
  /** Undefined when the package does not exist on npm. */
  readonly registry: { readonly integrity: string | undefined; readonly latest: string | undefined } | undefined;
}

export interface Decision {
  readonly state: "bootstrap" | "changed" | "pending" | "published";
  readonly message: string;
}

export function decide(packages: readonly RegistryState[]): Decision {
  const list = (selected: readonly RegistryState[]) => selected.map((item) => `${item.name}@${item.version}`).join(", ");
  const changed = packages.filter((item) => item.registry?.integrity !== undefined && item.registry.integrity !== item.integrity);
  if (changed.length > 0) {
    return { state: "changed", message: `${list(changed)} is on npm with other content. A release needs a new version.` };
  }
  const missing = packages.filter((item) => item.registry === undefined);
  if (missing.length > 0) {
    return { state: "bootstrap", message: `${list(missing)} needs the first publication by the owner, see docs/architecture/releases.md.` };
  }
  return packages.some((item) => item.registry?.integrity === undefined || item.registry.latest !== item.version)
    ? { state: "pending", message: `${list(packages)} is ready to publish or promote.` }
    : { state: "published", message: `${list(packages)} is already published and latest.` };
}

function releaseRoots(): readonly string[] {
  const release = process.env["RELEASE"] ?? "";
  const roots = Object.hasOwn(releases, release) ? releases[release] : undefined;
  assert.ok(roots, `Unknown release: ${release}`);
  return roots;
}

async function readManifest(packageRoot: string): Promise<{ name: string; version: string }> {
  return JSON.parse(await readFile(path.join(root, packageRoot, "package.json"), "utf8")) as { name: string; version: string };
}

async function readRegistry(name: string, version: string): Promise<RegistryState["registry"]> {
  const response = await fetch(`https://registry.npmjs.org/${name.replace("/", "%2f")}`, { signal: AbortSignal.timeout(60_000) });
  if (response.status === 404) return undefined;
  assert.equal(response.status, 200, `npm answered ${String(response.status)} for ${name}`);
  const document = (await response.json()) as {
    "dist-tags"?: Record<string, string>;
    versions?: Record<string, { dist: { integrity: string } }>;
  };
  return { integrity: document.versions?.[version]?.dist.integrity, latest: document["dist-tags"]?.["latest"] };
}

async function prepare(input: string, output: string): Promise<void> {
  const { GITHUB_SHA: source, GITHUB_EVENT_NAME, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env;
  assert.match(source ?? "", /^[0-9a-f]{40}$/u, "GITHUB_SHA is the release source");
  await mkdir(output, { recursive: true });
  assert.deepEqual(await readdir(output), [], "The output directory is empty");

  const packages = [];
  const states: RegistryState[] = [];
  for (const packageRoot of releaseRoots()) {
    const { name, version } = await readManifest(packageRoot);
    assert.match(version, /^\d+\.\d+\.\d+$/u, `${name} has a stable version`);
    const file = `${name.replace("@", "").replace("/", "-")}-${version}.tgz`;
    const bytes = await readFile(path.join(input, file));
    const integrity = `sha512-${createHash("sha512").update(bytes).digest("base64")}`;
    await copyFile(path.join(input, file), path.join(output, file));
    packages.push({ name, version, file, sha256: createHash("sha256").update(bytes).digest("hex"), integrity });
    states.push({ name, version, integrity, registry: await readRegistry(name, version) });
  }
  assert.equal(new Set(packages.map((item) => item.version)).size, 1, "Packages of one release have the same version");
  await writeFile(path.join(output, "release.json"), `${JSON.stringify({ schemaVersion: 1, repository, source, packages }, null, 2)}\n`);

  const { state, message } = decide(states);
  const manual = GITHUB_EVENT_NAME === "workflow_dispatch";
  const checksums = packages.map((item) => `- \`${item.sha256}\` ${item.file}`).join("\n");
  console.log(`${message}\n${checksums}`);
  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${message}\n\nSHA-256:\n\n${checksums}\n`);
  assert.ok(!(manual && state === "changed"), message);
  // A manual run also confirms versions that the owner published by hand.
  const publish = state === "pending" || (manual && state === "published");
  if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `publish=${String(publish)}\n`);
}

/** Each package checks the version installed from npm with the same consumer that checked the archive. */
async function verify(manifest: string): Promise<void> {
  const release = JSON.parse(await readFile(manifest, "utf8")) as { packages: { name: string; version: string; integrity: string }[] };
  for (const packageRoot of releaseRoots()) {
    const { name } = await readManifest(packageRoot);
    const item = release.packages.find((candidate) => candidate.name === name);
    assert.ok(item, `${name} is in the release`);
    const cwd = path.join(root, packageRoot);
    execFileSync("pnpm", ["install", "--frozen-lockfile", "--ignore-scripts"], { cwd, stdio: "inherit" });
    execFileSync(process.execPath, ["tests/packed-consumer.ts", `${name}@${item.version}`, item.integrity], { cwd, stdio: "inherit" });
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, first, second] = process.argv.slice(2);
  if (command === "prepare" && first && second) await prepare(path.resolve(first), path.resolve(second));
  else if (command === "verify" && first) await verify(path.resolve(first));
  else throw new Error("Usage: release.ts prepare <archives> <output> | verify <release.json>");
}
