/** The semantic colors a host owns; structurally compatible with the neutral theme contract. */
export interface ColorRoles {
  readonly surface: string;
  readonly panel: string;
  readonly text: string;
  readonly muted: string;
  readonly border: string;
  readonly focus: string;
  /** Read directly by TextField for its error message. */
  readonly danger: string;
}

/**
 * Tamagui's own components read their standard theme keys. A theme that carries only semantic
 * roles leaves buttons without a fill, so the renderer adapter derives those keys. The fill uses
 * `border` so a control stays visible both on the page surface and on a panel.
 */
export function toTamaguiTheme<Roles extends ColorRoles>(roles: Roles) {
  return {
    ...roles,
    background: roles.border,
    "background-hover": roles.surface,
    "background-press": roles.panel,
    "background-focus": roles.surface,
    color: roles.text,
    "color-hover": roles.text,
    "color-press": roles.text,
    "color-focus": roles.text,
    "border-color": roles.border,
    "border-color-hover": roles.focus,
    "border-color-press": roles.focus,
    "border-color-focus": roles.focus,
    "outline-color": roles.focus,
    "placeholder-color": roles.muted,
  };
}
