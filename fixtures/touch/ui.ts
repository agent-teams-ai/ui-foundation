import { createUiConfig } from "@agent-teams/ui-tamagui/config";
import { installThemeStyles } from "@agent-teams/ui-tamagui/styles";
import { checkContrast, createTheme } from "@agent-teams/ui-theme";
import { Platform } from "react-native";
import { createFont, createTamagui } from "tamagui";

export const light = createTheme({
  surface: "#f1f8f2",
  panel: "#ffffff",
  text: "#173125",
  muted: "#405c4a",
  accent: "#12643e",
  onAccent: "#ffffff",
  border: "#c8ddce",
  controlBorder: "#748d7d",
  focus: "#12643e",
  danger: "#a4222e",
});
export const dark = createTheme(light, {
  surface: "#10241a",
  panel: "#183426",
  text: "#ecfff2",
  muted: "#cde4d3",
  accent: "#8fdaa9",
  onAccent: "#102619",
  border: "#426a51",
  controlBorder: "#61866e",
  focus: "#8fdaa9",
  danger: "#ff9ea8",
});
for (const theme of [light, dark]) {
  if (checkContrast(theme).length > 0) {
    throw new Error("The palette of this product is not readable");
  }
}

// Built-in families, so the fixture does not load font files.
const family = Platform.select({ ios: "Georgia", android: "serif", default: "Georgia, serif" });
const font = createFont({
  family,
  size: { 4: 16 },
  lineHeight: { 4: 24 },
  weight: { 4: "400" },
  letterSpacing: { 4: 0 },
});
const base = createUiConfig({
  themes: {
    // `offline` belongs to this product only.
    touchLight: { ...light, offline: "#7a4a00" },
    touchDark: { ...dark, offline: "#f2c26b" },
  },
  fonts: { body: font, heading: font },
});
const twice = <Scale extends object>(scale: Scale) =>
  Object.fromEntries(
    Object.entries(scale).map(([key, value]) => [
      key,
      typeof value === "number" ? value * 2 : value,
    ]),
  ) as Scale;

/** Roomy: spacing and sizes differ from the defaults on purpose. */
export const config = createTamagui({
  ...base,
  tokens: {
    ...base.tokens,
    space: twice(base.tokens.space),
    size: twice(base.tokens.size),
    radius: { ...base.tokens.radius, md: 14 },
  },
});

type Config = typeof config;
declare module "tamagui" {
  interface TamaguiCustomConfig extends Config {}
}

export const stylesInstalled = installThemeStyles("touch", () => config.getCSS());
