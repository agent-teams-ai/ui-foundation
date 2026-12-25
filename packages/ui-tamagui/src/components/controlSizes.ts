export type ControlSize = "sm" | "md" | "lg";

// A plain number for `lineHeight` would be a multiple of the font size.
/** Plain numbers, because tokens and `sizing` of the host config must not change the height. */
export const controlSizes = {
  sm: { height: 32, padding: 10, fontSize: 14, lineHeight: "20px", icon: 16 },
  md: { height: 40, padding: 14, fontSize: 16, lineHeight: "24px", icon: 20 },
  // At least the 48 dp touch target of Android and the 44 pt of iOS.
  lg: { height: 48, padding: 18, fontSize: 16, lineHeight: "24px", icon: 20 },
} as const satisfies Record<ControlSize, unknown>;

export const DISABLED_OPACITY = 0.5;
/** Focus outline, shown for keyboard focus. `Dialog` leaves room for it. */
export const OUTLINE_WIDTH = 2;
export const OUTLINE_OFFSET = 2;
