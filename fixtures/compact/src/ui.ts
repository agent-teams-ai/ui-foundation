import { createUiConfig } from "@agent-teams/ui-tamagui/config";
import { installThemeStyles } from "@agent-teams/ui-tamagui/styles";
import { checkContrast, createTheme } from "@agent-teams/ui-theme";
import { createFont, createTamagui } from "tamagui";

const light = createTheme({
  surface: "#f4f8fc",
  panel: "#ffffff",
  text: "#142538",
  muted: "#4b5f75",
  accent: "#0754a5",
  onAccent: "#ffffff",
  border: "#cbd9e7",
  controlBorder: "#788a9e",
  focus: "#0754a5",
  danger: "#ae2537",
});
const dark = createTheme(light, {
  surface: "#101b29",
  panel: "#18283a",
  text: "#edf5ff",
  muted: "#b3c6d9",
  accent: "#8dc5ff",
  onAccent: "#102238",
  border: "#3c536b",
  controlBorder: "#63798f",
  focus: "#8dc5ff",
  danger: "#ff9da7",
});
for (const theme of [light, dark]) {
  if (checkContrast(theme).length > 0) {
    throw new Error("The palette of this product is not readable");
  }
}

const font = (family: string) =>
  createFont({
    family,
    size: { 4: 14 },
    lineHeight: { 4: 20 },
    weight: { 4: "400" },
    letterSpacing: { 4: 0 },
  });
const base = createUiConfig({
  themes: {
    // `success` belongs to this product only.
    compactLight: { ...light, success: "#17663a" },
    compactDark: { ...dark, success: "#7fdca4" },
  },
  fonts: {
    body: font("Verdana, sans-serif"),
    heading: font("Georgia, serif"),
    code: font("monospace"),
  },
});
const half = <Scale extends object>(scale: Scale) =>
  Object.fromEntries(
    Object.entries(scale).map(([key, value]) => [
      key,
      typeof value === "number" ? value / 2 : value,
    ]),
  ) as Scale;

/** Dense and nearly square: spacing, sizes and corners differ from the defaults on purpose. */
export const config = createTamagui({
  ...base,
  sizing: { ...base.sizing, default: "xs" },
  tokens: {
    ...base.tokens,
    space: half(base.tokens.space),
    size: half(base.tokens.size),
    radius: { ...base.tokens.radius, md: 2, 4: 3 },
  },
});

type Config = typeof config;
declare module "tamagui" {
  interface TamaguiCustomConfig extends Config {}
}

/** `false` on a server, where the provider writes the CSS into the page. */
export const stylesInstalled = installThemeStyles("compact-fixture", () => config.getCSS());
