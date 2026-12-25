import { createV6Config } from "@tamagui/config/v6";
import { createTamagui } from "tamagui";
import { toTamaguiTheme } from "ui-form-dialog-experiment/theme";
import { contrastFailures, createTheme } from "theme-contract-experiment";

export const light = createTheme({ surface: "#f1f8f2", panel: "#ffffff", text: "#173125", muted: "#405c4a", accent: "#12643e", onAccent: "#ffffff", border: "#c8ddce", focus: "#12643e", danger: "#a4222e" });
export const dark = createTheme(light, { surface: "#10241a", panel: "#183426", text: "#ecfff2", muted: "#b4ceba", accent: "#8fdaa9", onAccent: "#102619", border: "#426a51", focus: "#8fdaa9", danger: "#ff9ea8" });
for (const theme of [light, dark]) {
  if (contrastFailures(theme).length > 0) throw new Error("This product's palette is not readable");
}
export const config = createTamagui(createV6Config({ themes: { fixtureLight: toTamaguiTheme(light), fixtureDark: toTamaguiTheme(dark) } }));
