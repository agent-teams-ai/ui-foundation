// Exercise the public commands with real npm against an isolated registry. The small archives model
// package selection and peer resolution only; packed-consumer.ts separately checks the real API.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

void test("the README installs the exact UI pair when either latest tag lags", async () => {
  const library = path.dirname(import.meta.dirname);
  const readme = await readFile(path.join(library, "README.md"), "utf8");
  const commands = /```sh\n([\s\S]*?)```/u.exec(readme)?.[1]?.trim().split("\n");
  assert.ok(commands?.length === 2, "the quick start has two install commands");
  const manifest = JSON.parse(await readFile(path.join(library, "package.json"), "utf8")) as {
    name: string;
    version: string;
    peerDependencies: Record<string, string>;
    peerDependenciesMeta: Record<string, { optional?: boolean }>;
    devDependencies: Record<string, string>;
  };
  const theme = "@agent-teams/ui-theme";
  const version = manifest.version;
  const versionsOf = (name: string) =>
    name === theme || name === manifest.name
      ? ["0.0.0", version]
      : [manifest.devDependencies[name]!];
  assert.equal(manifest.peerDependencies[theme], version, "the UI pair shares one exact version");
  const work = await mkdtemp(path.join(tmpdir(), "ui-install-recipe-"));
  const archives = new Map<string, Buffer>();
  const documents = new Map<string, Record<string, unknown>>();
  let origin = "";
  const server = createServer((request, response) => {
    const key = decodeURIComponent((request.url ?? "").slice(1));
    const archive = archives.get(key);
    const document = documents.get(key);
    response.writeHead(archive || document ? 200 : 404, {
      "content-type": archive ? "application/octet-stream" : "application/json",
    });
    response.end(archive ?? JSON.stringify(document ?? { error: "fixture package absent" }));
  });
  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    assert.ok(address !== null && typeof address !== "string");
    origin = `http://127.0.0.1:${String(address.port)}`;
    await mkdir(path.join(work, "package"));
    for (const name of [theme, manifest.name, ...Object.keys(manifest.peerDependencies)]) {
      if (documents.has(name) || manifest.peerDependenciesMeta[name]?.optional === true) {
        continue;
      }
      const versions: Record<string, unknown> = {};
      const selectedVersions = versionsOf(name);
      for (const selected of selectedVersions) {
        const metadata = {
          name,
          version: selected,
          ...(name === manifest.name
            ? {
                peerDependencies: { ...manifest.peerDependencies, [theme]: selected },
                peerDependenciesMeta: manifest.peerDependenciesMeta,
              }
            : {}),
        };
        await writeFile(path.join(work, "package/package.json"), JSON.stringify(metadata));
        const bytes = execFileSync("tar", ["-czf", "-", "-C", work, "package"]);
        const key = `${name}-${selected}.tgz`;
        archives.set(key, bytes);
        versions[selected] = {
          ...metadata,
          dist: {
            tarball: `${origin}/${encodeURIComponent(key)}`,
            integrity: `sha512-${createHash("sha512").update(bytes).digest("base64")}`,
          },
        };
      }
      documents.set(name, {
        name,
        versions,
        "dist-tags": { latest: selectedVersions.at(-1) },
      });
    }
    await writeFile(path.join(work, "user.npmrc"), "");
    await writeFile(path.join(work, "global.npmrc"), "");
    const npm = async (cwd: string, command: string) => {
      const [executable, ...args] = command.split(/\s+/u);
      assert.equal(executable, "npm");
      const child = spawn("npm", [...args, "--ignore-scripts", "--no-audit", "--no-fund"], {
        cwd,
        env: {
          ...process.env,
          npm_config_registry: origin,
          npm_config_cache: path.join(cwd, ".cache"),
          npm_config_userconfig: path.join(work, "user.npmrc"),
          npm_config_globalconfig: path.join(work, "global.npmrc"),
          npm_config_fetch_retries: "0",
          npm_config_fetch_timeout: "10000",
        },
        timeout: 30_000,
      });
      let output = "";
      child.stdout.on("data", (data: Buffer) => {
        output += data.toString();
      });
      child.stderr.on("data", (data: Buffer) => {
        output += data.toString();
      });
      const result: unknown[] = await once(child, "close");
      return { code: result[0], output };
    };
    for (const lagging of [theme, manifest.name]) {
      for (const name of [theme, manifest.name]) {
        documents.get(name)!["dist-tags"] = { latest: name === lagging ? "0.0.0" : version };
      }
      const consumer = await mkdtemp(path.join(work, "consumer-"));
      await writeFile(path.join(consumer, "package.json"), '{"private":true}');
      for (const [index, command] of commands.entries()) {
        const result = await npm(consumer, command);
        assert.equal(result.code, 0, `quick-start command ${String(index + 1)}: ${result.output}`);
      }
      const lock = JSON.parse(await readFile(path.join(consumer, "package-lock.json"), "utf8")) as {
        packages: Record<string, { version: string; dependencies?: Record<string, string> }>;
      };
      for (const name of [theme, manifest.name]) {
        assert.equal(
          lock.packages[""]?.dependencies?.[name],
          version,
          "root pins the selected pair",
        );
        assert.equal(lock.packages[`node_modules/${name}`]?.version, version);
      }
    }
    // This must fail for a peer conflict, not because the fixture registry is unavailable. It also
    // guards the documented exact theme selector: removing that selector must make this check fail.
    const invalid = await mkdtemp(path.join(work, "mismatched-"));
    await writeFile(path.join(invalid, "package.json"), '{"private":true}');
    const result = await npm(
      invalid,
      commands[0]!.replace(`${theme}@${version}`, `${theme}@0.0.0`),
    );
    assert.notEqual(result.code, 0, "an incompatible exact pair is refused");
    assert.match(result.output, /ERESOLVE/u, result.output);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
    await rm(work, { recursive: true, force: true });
  }
});
