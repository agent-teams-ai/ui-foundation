import assert from "node:assert/strict";
import test from "node:test";
import { checkContrast, createTheme, type Theme, type ThemeOverrides } from "../dist/index.js";

// Mid gray is readable on both black and white, so each case below breaks exactly one pair.
const mid = "#757575";
const base: Theme = {
  surface: "#000000",
  panel: "#ffffff",
  text: mid,
  muted: mid,
  accent: "#000000",
  onAccent: "#ffffff",
  border: "#ffffff",
  controlBorder: mid,
  focus: mid,
  danger: mid,
};
const { text: _, ...withoutText } = base;

void test("a theme is a frozen copy and overrides do not leak into the base", () => {
  const theme = createTheme(base, { accent: "#12ABcd", border: undefined });
  assert.deepEqual({ ...theme }, { ...base, accent: "#12abcd" });
  assert.equal(base.accent, "#000000");
  assert.ok(Object.isFrozen(theme));
});

void test("malformed themes are rejected", () => {
  const cases: [string, unknown, unknown, RegExp][] = [
    ["not an object", null, {}, /Invalid base/u],
    ["array", [], {}, /Invalid base/u],
    ["incomplete", withoutText, {}, /Missing base role: text/u],
    ["override hides a missing role", withoutText, { text: mid }, /Missing base role: text/u],
    [
      "inherited role",
      Object.assign(Object.create({ text: mid }), withoutText),
      {},
      /Missing base role: text/u,
    ],
    ["undefined role", { ...base, text: undefined }, { text: mid }, /Invalid base role: text/u],
    ["unknown role", { ...base, success: mid }, {}, /Unknown base role: success/u],
    ["unknown override", base, { success: mid }, /Unknown overrides role: success/u],
    ["symbol override", base, { [Symbol("x")]: mid }, /Unknown overrides role/u],
    ["null overrides", base, null, /Invalid overrides/u],
  ];
  for (const color of [
    "#fff",
    "#12345g",
    "#12345678",
    "#123456\n",
    "black",
    "rgb(0, 0, 0)",
    "",
    42,
  ]) {
    cases.push([`base ${color}`, { ...base, text: color }, {}, /Invalid base role: text/u]);
    cases.push([`override ${color}`, base, { text: color }, /Invalid overrides role: text/u]);
  }
  for (const [name, value, overrides, message] of cases) {
    assert.throws(
      () => createTheme(value as Theme, overrides as ThemeOverrides),
      (error) => error instanceof TypeError && message.test(error.message),
      name,
    );
  }
  assert.throws(() => checkContrast({ ...base, text: "black" }), TypeError);
});

void test("each unreadable pair is reported on its own", () => {
  assert.deepEqual(checkContrast(base), []);
  // Text can only differ from muted text where the page and the panel have the same color.
  const dark: ThemeOverrides = { panel: "#000000", border: "#333333" };
  const cases: [string, number, ThemeOverrides][] = [
    ["text/surface", 4.5, { text: "#000000" }],
    ["text/panel", 4.5, { text: "#ffffff", border: "#000000" }],
    ["text/border", 4.5, { ...dark, muted: "#ffffff" }],
    ["muted/surface", 4.5, { muted: "#000000" }],
    ["muted/panel", 4.5, { muted: "#ffffff", border: "#000000" }],
    ["muted/border", 4.5, { ...dark, text: "#ffffff" }],
    ["onAccent/accent", 4.5, { onAccent: "#000000" }],
    ["danger/surface", 4.5, { danger: "#000000" }],
    ["danger/panel", 4.5, { danger: "#ffffff" }],
    ["controlBorder/surface", 3, { controlBorder: "#000000" }],
    ["controlBorder/panel", 3, { controlBorder: "#ffffff" }],
    ["focus/surface", 3, { focus: "#000000" }],
    ["focus/panel", 3, { focus: "#ffffff" }],
  ];
  for (const [pair, minimum, overrides] of cases) {
    const failures = checkContrast(createTheme(base, overrides));
    assert.deepEqual(
      failures.map((f) => [`${f.foreground}/${f.background}`, f.minimum]),
      [[pair, minimum]],
    );
  }
});

const close = (actual: number, expected: number) => {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual}`);
};

void test("a failure reports the exact WCAG ratio", () => {
  const ratio = (overrides: ThemeOverrides) => {
    const [failure, ...rest] = checkContrast(createTheme(base, overrides));
    assert.ok(failure && rest.length === 0);
    return failure.ratio;
  };
  // Relative luminance of pure red, green and blue is 0.2126, 0.7152 and 0.0722.
  close(ratio({ danger: "#ff0000" }), 1.05 / 0.2626);
  close(ratio({ danger: "#00ff00" }), 1.05 / 0.7652);
  close(ratio({ danger: "#0000ff" }), 0.1222 / 0.05);
  // Published value for this common gray on white; it goes through the power curve.
  assert.equal(ratio({ danger: "#777777" }).toFixed(2), "4.48");
});

void test("the limits are 4.5 for text and 3 for indicators", () => {
  const onWhite = (overrides: ThemeOverrides) =>
    checkContrast(createTheme({ ...base, surface: "#ffffff" }, overrides)).length;
  assert.equal(onWhite({ danger: "#767676" }), 0); // 4.54
  assert.equal(onWhite({ danger: "#777777" }), 2); // 4.48 on surface and panel
  assert.equal(onWhite({ focus: "#949494" }), 0); // 3.03
  assert.equal(onWhite({ focus: "#959595" }), 2); // 2.99
});
