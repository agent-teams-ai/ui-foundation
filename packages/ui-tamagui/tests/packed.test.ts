// The archive installed in the fixtures by install-fixtures.ts, and what each bundler takes from it.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after } from "node:test";
import { pathToFileURL } from "node:url";

const fixtures = path.resolve(import.meta.dirname, "../../../fixtures");
const compact = path.join(fixtures, "compact");
const touch = path.join(fixtures, "touch");
const archive = path.join(compact, "vendor/ui-tamagui");
const work = mkdtempSync(path.join(tmpdir(), "ui-packed-"));
after(() => {
  rmSync(work, { recursive: true, force: true });
});
const run = (cwd: string, ...args: string[]) =>
  execFileSync("pnpm", ["exec", ...args], {
    cwd,
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    env: { ...process.env, CI: "1" },
  });
const filesIn = (directory: string) =>
  readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));

void test("the archive has only the build and its documents", () => {
  for (const file of filesIn(archive)) {
    assert.match(
      path.relative(archive, file),
      /^(?:package\.json|README\.md|CHANGELOG\.md|LICENSE|dist\/[\w./]+\.(?:js|d\.ts))$/u,
    );
  }
});

/** Package names imported by an entry, directly or through internal files. */
function packagesOf(entry: string): string[] {
  const seen = new Set<string>();
  const packages = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file)) {
      return;
    }
    seen.add(file);
    for (const [, specifier] of readFileSync(file, "utf8").matchAll(
      /(?:from|import)\s*"([^"]+)"/gu,
    )) {
      if (specifier!.startsWith(".")) {
        visit(path.resolve(path.dirname(file), specifier!));
      } else {
        packages.add(specifier!);
      }
    }
  };
  visit(path.join(archive, "dist", entry));
  return [...packages].toSorted();
}
void test("each entry imports only what it needs", () => {
  assert.deepEqual(packagesOf("index.js"), ["react", "react/jsx-runtime", "tamagui"]);
  assert.deepEqual(packagesOf("index.native.js"), [
    "react",
    "react-native",
    "react-native-safe-area-context",
    "react/jsx-runtime",
    "tamagui",
  ]);
  assert.deepEqual(packagesOf("theme/toTamaguiTheme.js"), ["@agent-teams/ui-theme"]);
  assert.deepEqual(packagesOf("config/createUiConfig.js"), [
    "@agent-teams/ui-theme",
    "@tamagui/config/v6-base",
  ]);
  assert.deepEqual(packagesOf("styles/installThemeStyles.js"), []);
  assert.deepEqual(packagesOf("styles/installThemeStyles.native.js"), []);
});

void test("internal files are closed", () => {
  const load = (specifier: string) =>
    execFileSync(
      process.execPath,
      ["--input-type=module", "--eval", `import.meta.resolve(${JSON.stringify(specifier)})`],
      { cwd: compact, stdio: "pipe" },
    );
  load("@agent-teams/ui-tamagui/theme");
  assert.throws(
    () => load("@agent-teams/ui-tamagui/dist/theme/toTamaguiTheme.js"),
    /ERR_PACKAGE_PATH_NOT_EXPORTED/u,
  );
});

void test("the documentation examples compile", () => {
  const directory = path.join(compact, "dist-readme"); // inside the fixture, to find its packages
  rmSync(directory, { recursive: true, force: true });
  mkdirSync(directory);
  try {
    const examples = [
      ...readFileSync(path.join(archive, "README.md"), "utf8").matchAll(
        /```tsx\n\/\/ (\S+)\n([\s\S]*?)```/gu,
      ),
    ];
    assert.equal(examples.length, 2);
    for (const [, name, code] of examples) {
      writeFileSync(path.join(directory, name!), code!);
    }
    writeFileSync(
      path.join(directory, "tsconfig.json"),
      JSON.stringify({ extends: "../tsconfig.json", include: ["*"] }),
    );
    run(compact, "tsc", "-p", directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

interface SourceMap {
  readonly sources?: (string | null)[];
  readonly sections?: { readonly map: SourceMap }[]; // Metro writes one map per module
}
const read = (map: SourceMap): string[] => [
  ...(map.sources ?? []).filter((source) => source !== null),
  ...(map.sections ?? []).flatMap((section) => read(section.map)),
];

/** Library files and React Native packages among the sources of a bundle. */
function sourcesOf(directory: string) {
  const maps = filesIn(directory).filter((file) => file.endsWith(".map"));
  assert.ok(maps.length > 0, "the bundle has source maps");
  const sources = maps.flatMap((file) => read(JSON.parse(readFileSync(file, "utf8")) as SourceMap));
  const library = sources.filter((source) => source.includes("@agent-teams/ui-tamagui/dist/"));
  return {
    library: new Set(library.map((source) => source.split("@agent-teams/ui-tamagui/dist/")[1]!)),
    reactNative: sources.some((source) => source.includes("node_modules/react-native/")),
    reactNativeWeb: sources.some((source) => source.includes("node_modules/react-native-web/")),
  };
}
function assertVariant(library: Set<string>, variant: "web" | "native") {
  const [taken, left] = variant === "web" ? [".js", ".native.js"] : [".native.js", ".js"];
  for (const file of ["components/Dialog/Dialog", "styles/installThemeStyles"]) {
    assert.ok(library.has(file + taken), `${file} is the ${variant} variant`);
    assert.ok(!library.has(file + left), `${file} has no other variant`);
  }
}

void test("Vite takes the web variant and needs no React Native", () => {
  const output = path.join(work, "vite");
  run(compact, "vite", "build", "--sourcemap", "--outDir", output);
  const { library, reactNative, reactNativeWeb } = sourcesOf(output);
  assertVariant(library, "web");
  assert.deepEqual({ reactNative, reactNativeWeb }, { reactNative: false, reactNativeWeb: false });
});

for (const platform of ["web", "ios", "android"] as const) {
  void test(`Metro takes the right variant for ${platform}`, () => {
    const output = path.join(work, platform);
    run(
      touch,
      "expo",
      "export",
      "--platform",
      platform,
      "--source-maps",
      "--no-bytecode",
      "--output-dir",
      output,
    );
    const { library, reactNative } = sourcesOf(output);
    assertVariant(library, platform === "web" ? "web" : "native");
    assert.equal(reactNative, platform !== "web");
  });
}

void test("a server renders the components, and one request does not affect another", async () => {
  const output = path.join(work, "server");
  run(
    compact,
    "vite",
    "build",
    "--ssr",
    "src/server.tsx",
    "--outDir",
    output,
    "--config",
    "vite.server.config.ts",
  );
  const { renderPage, renderInvalidField, stylesInstalled } = (await import(
    pathToFileURL(path.join(output, "server.js")).href
  )) as {
    renderPage: (props: { heading: string; initialTheme: string }) => string;
    renderInvalidField: () => string;
    stylesInstalled: boolean;
  };
  assert.equal(stylesInstalled, false);
  const dark = renderPage({ heading: "First", initialTheme: "compactDark" });
  const light = renderPage({ heading: "Second", initialTheme: "compactLight" });
  assert.match(dark, /First/u);
  assert.match(dark, /t_compactDark/u);
  assert.match(light, /t_compactLight/u);
  assert.doesNotMatch(light, /First|class="[^"]*t_compactDark/u);
  assert.doesNotMatch(dark, /role="dialog"/u);
  const field = renderInvalidField();
  // This provider is an ordinary one, without `isSubtreeRoot`.
  assert.match(
    field,
    /class="[^"]*t_compactLight/u,
    "the markup has its colors before JavaScript runs",
  );
  const description = /<input[^>]*aria-describedby="([^"]+)"/u.exec(field)?.[1];
  assert.ok(
    description !== undefined && description !== "" && field.includes(`id="${description}"`),
    "the error is linked in the server markup",
  );
});
