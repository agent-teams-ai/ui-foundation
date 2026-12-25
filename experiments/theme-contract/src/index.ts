export { contrastFailures, type ContrastFailure } from "./contrast.js";

/** The only list of roles; generators and types follow it. */
export const themeRoles = Object.freeze([
  "surface",
  "panel",
  "text",
  "muted",
  "accent",
  "onAccent",
  "border",
  "focus",
  "danger",
] as const);
export type Theme = { readonly [Role in (typeof themeRoles)[number]]: string };

/** Copy validated flat roles and freeze the independent result. */
export function createTheme(base: Theme, overrides: Readonly<Partial<Theme>> = {}): Theme {
  const allowed = new Set<string>(themeRoles);
  // Each value is read once, so the color returned is the color validated.
  const colors: Record<string, string> = {};
  for (const [label, value] of [
    ["base", base],
    ["overrides", overrides],
  ] as const) {
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      throw new TypeError(`Invalid ${label}`);
    }
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== "string" || !allowed.has(key)) {
        throw new TypeError(`Unknown ${label} role`);
      }
      const color = value[key as keyof Theme];
      if (typeof color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(color)) {
        throw new TypeError(`Invalid ${label} role: ${key}`);
      }
      colors[key] = color;
    }
  }
  for (const role of themeRoles) {
    if (!Object.hasOwn(base, role)) {
      throw new TypeError(`Missing base role: ${role}`);
    }
  }
  return Object.freeze(
    Object.fromEntries(themeRoles.map((role) => [role, colors[role]])) as Theme,
  );
}
