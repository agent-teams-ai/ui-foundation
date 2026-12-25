import type { ThemeRole } from "@agent-teams/ui-theme";

/** Tamagui takes a misspelled token for a CSS value and does not report it, so role names are checked here. */
export function roleToken<Role extends ThemeRole>(role: Role): Role {
  return role;
}
