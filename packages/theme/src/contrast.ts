import { createTheme, type Theme, type ThemeRole } from "./theme.js";

/** WCAG 2 level AA: 4.5 for normal text, 3 for the outline of a control and the focus indicator. */
const TEXT = 4.5;
const INDICATOR = 3;
const pairs = [
  ["text", "surface", TEXT],
  ["text", "panel", TEXT],
  // A neutral button is filled with `border`.
  ["text", "border", TEXT],
  ["muted", "surface", TEXT],
  ["muted", "panel", TEXT],
  // Secondary text, such as a placeholder, on that fill.
  ["muted", "border", TEXT],
  ["onAccent", "accent", TEXT],
  ["danger", "surface", TEXT],
  ["danger", "panel", TEXT],
  ["controlBorder", "surface", INDICATOR],
  ["controlBorder", "panel", INDICATOR],
  ["focus", "surface", INDICATOR],
  ["focus", "panel", INDICATOR],
] as const satisfies readonly (readonly [ThemeRole, ThemeRole, number])[];

export interface ContrastFailure {
  readonly foreground: ThemeRole;
  readonly background: ThemeRole;
  /** Measured contrast, not rounded. */
  readonly ratio: number;
  /** Lowest contrast allowed for this pair. */
  readonly minimum: number;
}

function luminance(hex: string): number {
  const channel = (offset: number): number => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/**
 * Returns the pairs of roles that are too close, or an empty list. Call it on the final theme,
 * after overrides, and keep the previous theme when the list is not empty.
 * Throws a `TypeError` on a malformed theme, which has no contrast to compare.
 */
export function checkContrast(theme: Theme): readonly ContrastFailure[] {
  const colors = createTheme(theme);
  return pairs.flatMap(([foreground, background, minimum]) => {
    const a = luminance(colors[foreground]);
    const b = luminance(colors[background]);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return ratio < minimum ? [{ foreground, background, ratio, minimum }] : [];
  });
}
