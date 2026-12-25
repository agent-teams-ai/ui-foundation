const roles = [
  "surface",
  "panel",
  "text",
  "muted",
  "accent",
  "onAccent",
  "border",
  "focus",
  "danger",
] as const;
export type Theme = { readonly [Role in (typeof roles)[number]]: string };

/** Copy validated flat roles and freeze the independent result. */
export function createTheme(base: Theme, overrides: Readonly<Partial<Theme>> = {}): Theme {
  const allowed = new Set<string>(roles);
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
  for (const role of roles) {
    if (!Object.hasOwn(base, role)) {
      throw new TypeError(`Missing base role: ${role}`);
    }
  }
  return Object.freeze(
    Object.fromEntries(roles.map((role) => [role, colors[role]])) as Theme,
  );
}
