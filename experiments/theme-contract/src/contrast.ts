import { createTheme, type Theme } from "./theme.js";

/** Text and its background. Focus, borders and interaction states need a check of the rendered control. */
const readablePairs = [
  ["text", "surface"],
  ["text", "panel"],
  ["muted", "surface"],
  ["muted", "panel"],
  ["onAccent", "accent"],
  ["danger", "panel"],
] as const satisfies readonly (readonly [keyof Theme, keyof Theme])[];
/** WCAG 2 level AA for normal text. */
const MINIMUM_RATIO = 4.5;

export interface ContrastFailure {
  readonly foreground: keyof Theme;
  readonly background: keyof Theme;
  readonly ratio: number;
}

function luminance(hex: string): number {
  const channel = (offset: number): number => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/**
 * Pairs that are too close to read, or an empty list. Call it on the result of `createTheme`,
 * after overrides, and keep the previous theme when the list is not empty. Throws on malformed colors,
 * which have no contrast to compare.
 */
export function contrastFailures(theme: Theme): readonly ContrastFailure[] {
  const colors = createTheme(theme);
  return readablePairs.flatMap(([foreground, background]) => {
    const a = luminance(colors[foreground]);
    const b = luminance(colors[background]);
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return ratio < MINIMUM_RATIO ? [{ foreground, background, ratio }] : [];
  });
}
