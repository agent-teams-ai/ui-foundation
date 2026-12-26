import assert from "node:assert/strict";
import test from "node:test";
import { createUiConfig } from "@agent-teams/ui-tamagui/config";
import { installThemeStyles } from "@agent-teams/ui-tamagui/styles";
import { toTamaguiTheme } from "@agent-teams/ui-tamagui/theme";
import { createTheme, themeRoles, type Theme } from "@agent-teams/ui-theme";
import { createFont } from "tamagui";

const theme = createTheme(
  Object.fromEntries(themeRoles.map((role, index) => [role, `#00000${index}`])) as Theme,
);

void test("each theme is converted and product colors are unchanged", () => {
  const { themes, fonts, settings } = createUiConfig({
    themes: { day: { ...theme, success: "rgb(1 2 3)" }, night: theme },
    fonts: {
      body: createFont({ family: "Brand", size: { 4: 10, sm: 19 }, lineHeight: { sm: 27 } }),
    },
  });
  assert.deepEqual(Object.keys(themes), ["day", "night"]);
  assert.equal(themes.day.success, "rgb(1 2 3)");
  assert.equal(themes.day.surface, theme.surface);
  assert.equal(themes.day.color, theme.text);
  assert.equal(themes.day["outline-color"], theme.focus);
  assert.equal(themes.day["border-color"], theme.controlBorder);
  assert.equal(
    "addThemeClassName" in settings,
    false,
    "the provider renders the theme class itself",
  );
  assert.equal(fonts.body.family, "Brand");
  const { size, lineHeight } = fonts.body as unknown as Record<
    "size" | "lineHeight",
    Record<string, unknown>
  >;
  assert.deepEqual(
    [size["sm"], lineHeight["sm"], size[4]],
    [19, 27, 10],
    "the scale does not replace sizes of the product",
  );
  assert.ok(size["xl"] !== undefined, "the scale adds what is missing");
  assert.notEqual(fonts.heading, undefined, "the font that was not given stays the system one");
});

void test("malformed themes are refused", () => {
  const { danger: _danger, ...incomplete } = theme;
  assert.throws(
    () => createUiConfig({ themes: { day: incomplete as Theme } }),
    /Missing base role: danger/u,
  );
  assert.throws(() => toTamaguiTheme({ ...theme, text: "red" }), /Invalid base role: text/u);
  // It would silently lose to the key derived from the roles.
  assert.throws(
    () => toTamaguiTheme({ ...theme, background: "#ffffff" }),
    /reserved name: background/u,
  );
});

void test("theme styles are left to the provider on a server", () => {
  assert.equal(
    installThemeStyles("server-test", () => assert.fail("the CSS is not read")),
    false,
  );
});
