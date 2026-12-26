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
  // In the order of publication: the components need the theme.
  "UI components": ["packages/theme", "packages/ui-tamagui"],
};

export interface RegistryState {
  readonly name: string;
  readonly version: string;
  /** Integrity of the archive checked in CI. */
  readonly integrity: string;
  /** Undefined when the package does not exist on npm. */
  readonly registry:
    | {
        /** Integrity of this version on npm. */
        readonly integrity: string | undefined;
        readonly deprecated: boolean;
        readonly latest: string | undefined;
      }
    | undefined;
}

export interface Decision {
  /** `blocked` publishes nothing and fails a manual run. */
  readonly action: "publish" | "none" | "blocked";
  readonly message: string;
}

function isOlder(version: string, latest: string): boolean {
  const parts = [version, latest].map((value) => {
    assert.match(value, /^\d+\.\d+\.\d+$/u, `${value} is a stable version`);
    return value.split(".").map(Number);
  });
  const [left = [], right = []] = parts;
  const index = left.findIndex((part, position) => part !== right[position]);
  return index !== -1 && (left[index] ?? 0) < (right[index] ?? 0);
}

const list = (selected: readonly RegistryState[]) =>
  selected.map((item) => `${item.name}@${item.version}`).join(", ");

/**
 * An automatic run only uploads new versions. Every main commit starts one, so moving `latest` to an
 * existing version there would undo a rollback made by the owner. That needs a manual run.
 */
export function decide(packages: readonly RegistryState[], manual: boolean): Decision {
  const blocked = (
    reason: string,
    matches: (item: RegistryState) => boolean,
  ): Decision | undefined => {
    const selected = packages.filter(matches);
    return selected.length > 0
      ? { action: "blocked", message: `${list(selected)} ${reason}` }
      : undefined;
  };
  const problem =
    blocked(
      "is on npm with other content. A release needs a new version.",
      ({ registry, integrity }) =>
        registry?.integrity !== undefined && registry.integrity !== integrity,
    ) ??
    blocked(
      "is deprecated on npm. A release needs a new version.",
      ({ registry }) => registry?.deprecated === true,
    ) ??
    blocked(
      "is older than latest on npm.",
      ({ registry, version }) =>
        registry?.latest !== undefined && isOlder(version, registry.latest),
    );
  if (problem) {
    return problem;
  }

  const missing = packages.filter((item) => item.registry === undefined);
  if (missing.length > 0) {
    // A manual run confirms the first publication, so it must not pass with only a part of it.
    if (manual && missing.length < packages.length) {
      return {
        action: "blocked",
        message: `${list(missing)} is not on npm yet, but the rest of the release is. Publish it first, see docs/architecture/releases.md.`,
      };
    }
    return {
      action: "none",
      message: `${list(missing)} needs the first publication by the owner, see docs/architecture/releases.md.`,
    };
  }
  if (manual) {
    return {
      action: "publish",
      message: `${list(packages)} will be published if absent, checked and set as latest.`,
    };
  }
  if (packages.every((item) => item.registry?.integrity === undefined)) {
    return { action: "publish", message: `${list(packages)} is new and will be published.` };
  }
  return packages.every((item) => item.registry?.latest === item.version)
    ? { action: "none", message: `${list(packages)} is already published and latest.` }
    : {
        action: "none",
        message: `${list(packages)} is on npm, at least in part, but is not latest. Only a manual run can change that.`,
      };
}

function releaseRoots(): readonly string[] {
  const release = process.env["RELEASE"] ?? "";
  const roots = Object.hasOwn(releases, release) ? releases[release] : undefined;
  assert.ok(roots, `Unknown release: ${release}`);
  return roots;
}

async function readManifest(packageRoot: string): Promise<{ name: string; version: string }> {
  return JSON.parse(await readFile(path.join(root, packageRoot, "package.json"), "utf8")) as {
    name: string;
    version: string;
  };
}

async function readRegistry(name: string, version: string): Promise<RegistryState["registry"]> {
  const response = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}`, {
    signal: AbortSignal.timeout(60_000),
  });
  if (response.status === 404) {
    return undefined;
  }
  assert.equal(response.status, 200, `npm answered ${String(response.status)} for ${name}`);
  const document = (await response.json()) as {
    "dist-tags"?: Record<string, string>;
    versions?: Record<string, { deprecated?: string | boolean; dist: { integrity: string } }>;
  };
  const published = document.versions?.[version];
  return {
    integrity: published?.dist.integrity,
    deprecated: Boolean(published?.deprecated),
    latest: document["dist-tags"]?.["latest"],
  };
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
    const file = `${name.slice(1).replaceAll("/", "-")}-${version}.tgz`;
    const bytes = await readFile(path.join(input, file));
    const integrity = `sha512-${createHash("sha512").update(bytes).digest("base64")}`;
    await copyFile(path.join(input, file), path.join(output, file));
    packages.push({
      name,
      version,
      file,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      integrity,
    });
    states.push({ name, version, integrity, registry: await readRegistry(name, version) });
  }
  assert.equal(
    new Set(packages.map((item) => item.version)).size,
    1,
    "Packages of one release have the same version",
  );
  await writeFile(
    path.join(output, "release.json"),
    `${JSON.stringify({ schemaVersion: 1, repository, source, packages }, null, 2)}\n`,
  );

  const manual = GITHUB_EVENT_NAME === "workflow_dispatch";
  if (manual) {
    const expected = process.env["EXPECTED_VERSION"];
    assert.equal(
      packages[0]?.version,
      expected,
      `The requested version ${String(expected)} is not the one on main`,
    );
  }
  const { action, message } = decide(states, manual);
  const checksums = packages.map((item) => `- \`${item.sha256}\` ${item.file}`).join("\n");
  console.log(`${message}\n${checksums}`);
  if (GITHUB_STEP_SUMMARY) {
    appendFileSync(GITHUB_STEP_SUMMARY, `${message}\n\nSHA-256:\n\n${checksums}\n`);
  }
  assert.ok(!(manual && action === "blocked"), message);
  if (GITHUB_OUTPUT) {
    appendFileSync(GITHUB_OUTPUT, `publish=${String(action === "publish")}\n`);
  }
}

/** Each package checks the version installed from npm with the same consumer that checked the archive. */
async function verify(manifest: string): Promise<void> {
  const release = JSON.parse(await readFile(manifest, "utf8")) as {
    packages: { name: string; version: string; integrity: string }[];
  };
  for (const packageRoot of releaseRoots()) {
    const { name } = await readManifest(packageRoot);
    const item = release.packages.find((candidate) => candidate.name === name);
    assert.ok(item, `${name} is in the release`);
    const cwd = path.join(root, packageRoot);
    execFileSync("pnpm", ["install", "--frozen-lockfile", "--ignore-scripts"], {
      cwd,
      stdio: "inherit",
    });
    execFileSync(
      process.execPath,
      ["tests/packed-consumer.ts", `${name}@${item.version}`, item.integrity],
      { cwd, stdio: "inherit" },
    );
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, first, second] = process.argv.slice(2);
  if (command === "prepare" && first && second) {
    await prepare(path.resolve(first), path.resolve(second));
  } else if (command === "verify" && first) {
    await verify(path.resolve(first));
  } else {
    throw new Error("Usage: release.ts prepare <archives> <output> | verify <release.json>");
  }
}
