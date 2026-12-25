import { createTheme, type Theme } from "theme-contract-experiment";
const brand: Theme = {
  surface: "#f4f8fc",
  panel: "#ffffff",
  text: "#142538",
  muted: "#52677d",
  accent: "#0754a5",
  onAccent: "#ffffff",
  border: "#cbd9e7",
  focus: "#0754a5",
  danger: "#ae2537",
};
const theme = createTheme(brand, { accent: "#123456" });
const other = createTheme(brand);
if (other.accent !== "#0754a5" || theme.accent === other.accent) {
  throw Error("override leaked");
}
const component = Object.freeze({ background: theme.accent, inset: 12 });
if (
  theme.accent !== "#123456" ||
  brand.accent !== "#0754a5" ||
  component.background !== "#123456" ||
  component.inset !== 12 ||
  !Object.isFrozen(theme)
) {
  throw Error("alpha isolation");
}
try {
  (theme as { accent: string }).accent = "#000000";
  throw Error("mutation accepted");
} catch (e) {
  if (!(e instanceof TypeError)) {
    throw e;
  }
}
if (false) {
  // @ts-expect-error A required role cannot be omitted.
  const missing: Theme = { surface: "#ffffff" };
  // @ts-expect-error Overrides have only declared roles.
  createTheme(brand, { unknown: "#ffffff" });
  // @ts-expect-error Readonly contract rejects assignment.
  theme.text = "#000000";
  void missing;
}
console.log("alpha: isolated override, local inset, immutable");
