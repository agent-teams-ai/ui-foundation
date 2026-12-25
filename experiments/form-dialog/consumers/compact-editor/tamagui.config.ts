import { createV6Config } from "@tamagui/config/v6";
import { createTamagui } from "tamagui";
import { toTamaguiTheme } from "ui-form-dialog-experiment/theme";
import { contrastFailures, createTheme } from "theme-contract-experiment";

export const light = createTheme({ surface: "#f4f8fc", panel: "#ffffff", text: "#142538", muted: "#52677d", accent: "#0754a5", onAccent: "#ffffff", border: "#cbd9e7", focus: "#0754a5", danger: "#ae2537" });
export const dark = createTheme(light, { surface: "#101b29", panel: "#18283a", text: "#edf5ff", muted: "#b3c6d9", accent: "#8dc5ff", onAccent: "#102238", border: "#3c536b", focus: "#8dc5ff", danger: "#ff9da7" });
for (const theme of [light, dark]) {
  if (contrastFailures(theme).length > 0) throw new Error("This product's palette is not readable");
}
const base = createV6Config({ themes: { fixtureLight: toTamaguiTheme(light), fixtureDark: toTamaguiTheme(dark) } });
// This product has nearly square corners: controls read the `md` radius, a dialog panel reads `4`.
export const config = createTamagui({ ...base, tokens: { ...base.tokens, radius: { ...base.tokens.radius, md: 2, 4: 3 } } });
