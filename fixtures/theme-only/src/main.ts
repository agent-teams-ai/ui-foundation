import {
  checkContrast,
  createTheme,
  themeRoles,
  type Theme,
  type ThemeOverrides,
  type ThemeRole,
} from "@agent-teams/ui-theme";
import { themeFromDtcg } from "@agent-teams/ui-theme/dtcg";

declare const console: { log(message: string): void };

function check(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}
function rejects(action: () => unknown, message: string): void {
  try {
    action();
  } catch (error) {
    if (error instanceof TypeError) {
      return;
    }
    throw error;
  }
  throw new Error(`accepted: ${message}`);
}

const brand: Theme = {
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
};

// A product applies a runtime change only when the final colors stay readable.
let applied = createTheme(brand);
function apply(overrides: ThemeOverrides): string {
  const next = createTheme(brand, overrides);
  const failures = checkContrast(next);
  if (failures.length === 0) {
    applied = next;
  }
  return failures
    .map((f) => `${f.foreground}/${f.background} ${f.ratio.toFixed(2)} < ${f.minimum}`)
    .join();
}
check(
  apply({ accent: "#0b3d75" }) === "" && applied.accent === "#0b3d75",
  "readable override refused",
);
const before = applied;
check(apply({ border: "#52677d" }).startsWith("text/border "), "unreadable button fill accepted");
check(applied === before && brand.accent === "#0754a5", "a refused override changed the theme");
rejects(() => ((applied as { accent: string }).accent = "#000000"), "mutation");

const channel = (hex: string, offset: number) =>
  Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
const tokens = Object.fromEntries(
  themeRoles.map((role: ThemeRole) => [
    role,
    {
      $type: "color",
      $value: { colorSpace: "srgb", components: [1, 3, 5].map((at) => channel(brand[role], at)) },
    },
  ]),
);
check(
  themeRoles.every((role) => themeFromDtcg(tokens)[role] === brand[role]),
  "DTCG colors differ",
);
rejects(
  () => themeFromDtcg({ ...tokens, text: { $type: "color", $value: "{accent}" } }),
  "unresolved alias",
);
rejects(() => createTheme({ surface: "#ffffff" } as Theme), "incomplete theme");

// Internal files are closed.
const internal: string = "@agent-teams/ui-theme/dist/theme.js";
const opened = await import(internal).then(
  () => true,
  () => false,
);
check(!opened, "internal file is importable");

/** Compiled, never called: each marked line must be a type error. */
export function typeErrors(theme: Theme): void {
  // @ts-expect-error A role is missing.
  createTheme({ surface: "#ffffff" });
  // @ts-expect-error The role is unknown.
  createTheme(brand, { success: "#ffffff" });
  // @ts-expect-error A color is a string.
  createTheme(brand, { accent: 42 });
  // @ts-expect-error A theme is read-only.
  theme.text = "#000000";
  // @ts-expect-error The role name is misspelled.
  const role: ThemeRole = "surfce";
  void role;
}

console.log("theme-only: works without React, rejects malformed and unreadable themes");
