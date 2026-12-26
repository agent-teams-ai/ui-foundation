import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { themeFromDtcg } from "../dist/dtcg.js";
import { checkContrast, type Theme } from "../dist/index.js";

type Tokens = Record<string, { $type?: string; $value: Record<string, unknown> }>;
// Token sources and generated colors of typescript-frontend-template at 561dda9, with `controlBorder` added
// and `muted` moved towards `text` where it was below 4.5 on `border`.
const read = async (name: string): Promise<unknown> =>
  JSON.parse(await readFile(new URL(`template/${name}.json`, import.meta.url), "utf8"));
const expected = (await read("expected")) as Record<string, Theme>;
const tokens = (await read("oceanLight")) as Tokens;

void test("the four template themes keep their colors and pass the contrast check", async () => {
  assert.equal(Object.keys(expected).length, 4);
  for (const [name, colors] of Object.entries(expected)) {
    const theme = themeFromDtcg(await read(name));
    assert.deepEqual({ ...theme }, colors, name);
    assert.deepEqual(checkContrast(theme), [], name);
  }
});

void test("group metadata and an inherited type are accepted", () => {
  const untyped = Object.fromEntries(
    Object.entries(tokens).map(([name, { $value }]) => [
      name,
      { $value: { ...$value, alpha: 1 }, path: [name], original: { $value }, attributes: {} },
    ]),
  );
  const theme = themeFromDtcg({ $type: "color", $description: "Ocean", ...untyped });
  assert.deepEqual({ ...theme }, expected["oceanLight"]);
  assert.throws(
    () => themeFromDtcg(Object.assign(Object.create({ $type: "color" }), untyped)),
    /Token type is not color: surface/u,
  );
  assert.throws(() => themeFromDtcg(untyped), /Token type is not color: surface/u);
});

void test("components are rounded to the nearest channel value", () => {
  // Three decimals, as design tools export: 244.035, 248.115 and 251.94 of 255.
  const surface = {
    $type: "color",
    $value: { colorSpace: "srgb", components: [0.957, 0.973, 0.988] },
  };
  assert.equal(themeFromDtcg({ ...tokens, surface }).surface, "#f4f8fc");
});

void test("tokens that are not resolved opaque sRGB roles are rejected", () => {
  const { text, ...incomplete } = tokens;
  const value = text!.$value;
  const withText = (token: unknown) => ({ ...tokens, text: token });
  const withValue = (change: object) =>
    withText({ $type: "color", $value: { ...value, ...change } });
  const cases: [string, unknown, RegExp][] = [
    ["not a group", [], /must be a group/u],
    ["missing role", incomplete, /Missing base role: text/u],
    ["unknown role", { ...tokens, success: text }, /Unknown base role: success/u],
    [
      "prototype key",
      JSON.parse(`{"__proto__":${JSON.stringify(text)},${JSON.stringify(tokens).slice(1)}`),
      /Unknown base role: __proto__/u,
    ],
    ["nested group", { color: tokens }, /Not a color token: color/u],
    [
      "unresolved group",
      { ...tokens, $extends: "{base}" },
      /Unresolved group property: \$extends/u,
    ],
    ["reference", withText({ $type: "color", $ref: "#/accent" }), /Not a color token: text/u],
    [
      "reference next to a value",
      withText({ ...text, $ref: "#/accent" }),
      /Unresolved reference: text/u,
    ],
    [
      "reference in a value",
      withValue({ $ref: "#/accent/$value" }),
      /Unresolved or unsupported color: text/u,
    ],
    ["child token", withText({ ...text, hover: text }), /Nested token: text/u],
    ["deep child token", withText({ ...text, state: { hover: text } }), /Nested token: text/u],
    [
      "other type",
      withText({ $type: "dimension", $value: value }),
      /Token type is not color: text/u,
    ],
    [
      "alias",
      withText({ $type: "color", $value: "{accent}" }),
      /Unresolved or unsupported color: text/u,
    ],
    [
      "hex string",
      withText({ $type: "color", $value: "#142538" }),
      /Unresolved or unsupported color: text/u,
    ],
    ["other color space", withValue({ colorSpace: "display-p3" }), /not sRGB: text/u],
    ["transparent", withValue({ alpha: 0.5 }), /not opaque: text/u],
  ];
  for (const components of [
    [0, 0],
    [0, 0, 0, 1],
    [0, 0, 1.01],
    [0, 0, -0.01],
    [0, 0, NaN],
    ["none", 0, 0],
    Object.assign([], { length: 3 }), // holes, which `every` would skip
    "000",
  ]) {
    cases.push([
      `components ${String(components)}`,
      withValue({ components }),
      /three components from 0 to 1: text/u,
    ]);
  }
  for (const [name, input, message] of cases) {
    assert.throws(
      () => themeFromDtcg(input),
      (error) => error instanceof TypeError && message.test(error.message),
      name,
    );
  }
});
