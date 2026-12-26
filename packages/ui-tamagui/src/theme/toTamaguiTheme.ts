import { createTheme, themeRoles, type Theme } from "@agent-teams/ui-theme";

const roleNames = new Set<string>(themeRoles);

/** Theme keys that Tamagui's own components read. */
function tamaguiKeys(theme: Theme) {
  return {
    background: theme.border,
    "background-hover": theme.surface,
    "background-press": theme.panel,
    "background-focus": theme.surface,
    color: theme.text,
    "color-hover": theme.text,
    "color-press": theme.text,
    "color-focus": theme.text,
    "border-color": theme.controlBorder,
    "border-color-hover": theme.focus,
    "border-color-press": theme.focus,
    "border-color-focus": theme.focus,
    "outline-color": theme.focus,
    "placeholder-color": theme.muted,
    "shadow-color": "rgba(0, 0, 0, 0.15)",
  };
}

export type TamaguiTheme<Colors extends Theme = Theme> = Colors & ReturnType<typeof tamaguiKeys>;

/**
 * Converts the shared roles to a Tamagui theme. The keys of Tamagui's own components are derived,
 * so a plain Tamagui control next to ours stays visible on the page and on a panel.
 * Product colors next to the roles are passed through unchanged.
 * Throws a `TypeError` on a missing role, a malformed role color or a product color that takes a derived key.
 */
export function toTamaguiTheme<Colors extends Theme>(colors: Colors): TamaguiTheme<Colors> {
  const entries = Object.entries(colors);
  const theme = createTheme(
    Object.fromEntries(entries.filter(([name]) => roleNames.has(name))) as Theme,
  );
  const derived = tamaguiKeys(theme);
  const taken = entries.find(([name]) => Object.hasOwn(derived, name));
  if (taken) {
    throw new TypeError(`Product color uses a reserved name: ${taken[0]}`);
  }
  return { ...colors, ...theme, ...derived };
}
