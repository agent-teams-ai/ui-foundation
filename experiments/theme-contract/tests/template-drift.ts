// Compares this contract with the token generator of a frontend template checkout.
// Usage, after building the contract: node tests/template-drift.ts <template checkout>
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { contrastFailures, createTheme, themeRoles, type Theme } from "theme-contract-experiment";

const checkout = process.argv[2];
assert.ok(checkout, "pass the path of a template checkout");
const generator = await readFile(join(checkout, "scripts/tokens/generate-themes.ts"), "utf8");
const generated = await readFile(join(checkout, "apps/universal/src/theme/tokens.ts"), "utf8");

/** Role names in the generator's own list. A renamed or reshaped list must fail here, not pass as empty. */
function generatorRoles(source: string): string[] {
  const list = /^const keys = \[([^\]]*)\] as const;$/mu.exec(source)?.[1];
  assert.ok(list, "the generator no longer declares its role list as `keys`");
  return [...list.matchAll(/"([^"]+)"/gu)].map(([, role]) => role!);
}
function checkRoles(roles: readonly string[]): void {
  assert.deepEqual([...roles].sort(), [...themeRoles].sort(), "the generator and the contract have different roles");
}
/** Reads the generated literal as data; nothing from the checkout is executed. */
function parseThemes(source: string): Record<string, Theme> {
  const literal = /^export const themes = (\{.*?^\}) as const;$/msu.exec(source)?.[1];
  assert.ok(literal, "the generated file no longer declares `themes`");
  return JSON.parse(literal.replace(/^(\s*)(\w+):/gmu, '$1"$2":').replace(/,(\s*\})/gu, "$1")) as Record<string, Theme>;
}
function checkThemes(themes: Record<string, Theme>): void {
  assert.ok(Object.keys(themes).length > 0, "the template has no generated themes");
  for (const [name, colors] of Object.entries(themes)) {
    assert.deepEqual({ ...createTheme(colors) }, { ...colors }, name);
    assert.deepEqual(contrastFailures(createTheme(colors)), [], name);
  }
}

const roles = generatorRoles(generator);
const themes = parseThemes(generated);
checkRoles(roles);
checkThemes(themes);

// Drift in either direction is detected.
assert.throws(() => checkRoles(roles.slice(1)), /different roles/u);
assert.throws(() => checkRoles([...roles, "warning"]), /different roles/u);
assert.throws(() => generatorRoles(generator.replace("const keys", "const names")), /no longer declares/u);
assert.throws(() => parseThemes(generated.replace("const themes", "const palettes")), /no longer declares/u);
const [name, colors] = Object.entries(themes)[0]!;
const { danger: _, ...incomplete } = colors;
assert.throws(() => checkThemes({ [name]: incomplete as Theme }), /Missing base role: danger/u);
assert.throws(() => checkThemes({ [name]: { ...colors, warning: "#ffffff" } as Theme }), /Unknown base role/u);

console.log(JSON.stringify({ roles: roles.length, themes: Object.keys(themes), drift: "none", negativeControls: "PASS" }));
