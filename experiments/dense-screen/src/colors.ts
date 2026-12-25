import { createTheme } from "@agent-teams/ui-theme";

export const light = createTheme({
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
export const dark = createTheme(light, {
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
