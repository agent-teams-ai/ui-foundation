/** The only list of roles; types, checks and generators follow it. */
export const themeRoles = Object.freeze([
  "surface",
  "panel",
  "text",
  "muted",
  "accent",
  "onAccent",
  "border",
  "controlBorder",
  "focus",
  "danger",
] as const);
export type ThemeRole = (typeof themeRoles)[number];
/** One opaque `#rrggbb` color per role. `createTheme` returns lowercase. */
export type Theme = { readonly [Role in ThemeRole]: string };
/** `undefined` keeps the base color. */
export type ThemeOverrides = { readonly [Role in ThemeRole]?: string | undefined };

/**
 * Validates a complete base and optional overrides and returns a frozen copy.
 * Throws a `TypeError` on a missing or unknown role and on any other color format.
 * It does not compare colors: call `checkContrast` on the result.
 */
export function createTheme(base: Theme, overrides: ThemeOverrides = {}): Theme {
  const allowed = new Set<string>(themeRoles);
  // Each value is read once, so the color returned is the color validated.
  const colors: Record<string, string> = {};
  for (const [label, value] of [
    ["base", base],
    ["overrides", overrides],
  ] as const) {
    // Callers without type checks can pass anything.
    const given: unknown = value;
    if (given === null || typeof given !== "object" || Array.isArray(given)) {
      throw new TypeError(`Invalid ${label}`);
    }
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== "string" || !allowed.has(key)) {
        throw new TypeError(`Unknown ${label} role: ${String(key)}`);
      }
      const color = value[key as ThemeRole];
      if (color === undefined && label === "overrides") {
        continue;
      }
      if (typeof color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(color)) {
        throw new TypeError(`Invalid ${label} role: ${key}`);
      }
      colors[key] = color.toLowerCase();
    }
    // After the base only: an override does not make up for an incomplete base.
    if (label === "base") {
      for (const role of themeRoles) {
        if (!Object.hasOwn(colors, role)) {
          throw new TypeError(`Missing base role: ${role}`);
        }
      }
    }
  }
  return Object.freeze(Object.fromEntries(themeRoles.map((role) => [role, colors[role]])) as Theme);
}
