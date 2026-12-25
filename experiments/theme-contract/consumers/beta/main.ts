import { contrastFailures, createTheme, type Theme } from "theme-contract-experiment";
const brand: Theme = {
  surface: "#f3f8f3",
  panel: "#ffffff",
  text: "#193127",
  muted: "#526a5c",
  accent: "#17643d",
  onAccent: "#ffffff",
  border: "#cbded0",
  focus: "#17643d",
  danger: "#ae2537",
};
const theme = createTheme(brand, { border: "#112233" });
const component = Object.freeze({ outline: theme.border, corner: 5 });
if (
  theme.accent !== "#17643d" ||
  theme.border !== "#112233" ||
  brand.border !== "#cbded0" ||
  component.outline !== "#112233" ||
  component.corner !== 5 ||
  !Object.isFrozen(theme)
) {
  throw Error("beta isolation");
}
for (const [base, override] of [
  [{ surface: "#ffffff" }, {}],
  [brand, { accent: 42 }],
  [brand, { unknown: "#ffffff" }],
  [{ ...brand, text: undefined }, { text: "#123456" }],
  [
    Object.fromEntries(Object.entries(brand).filter(([key]) => key !== "text")),
    { text: "#123456" },
  ],
  [brand, { [Symbol("bad")]: "#ffffff" }],
  [
    Object.assign(
      Object.create({ text: "#123456" }) as object,
      Object.fromEntries(Object.entries(brand).filter(([key]) => key !== "text")),
    ),
    { text: "#123456" },
  ],
] as const) {
  let rejected = false;
  try {
    createTheme(base as Theme, override as Partial<Theme>);
  } catch (e) {
    if (!(e instanceof TypeError)) {
      throw e;
    }
    rejected = true;
  }
  if (!rejected) {
    throw Error("invalid input accepted");
  }
}
for (const text of ["#12345g", "#fff", "black"]) {
  let rejected = false;
  try {
    contrastFailures({ ...brand, text });
  } catch (e) {
    rejected = e instanceof TypeError;
  }
  if (!rejected) {
    throw Error(`contrast of a malformed color accepted: ${text}`);
  }
}
console.log("beta: distinct brand, local corner, invalid input rejected");
