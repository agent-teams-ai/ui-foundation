import type { ReactElement } from "react";
import { useWindowDimensions } from "react-native";
import { DialogFrame } from "./DialogFrame.js";
import type { DialogProps } from "./dialogProps.js";
import { useHardwareBack } from "./useHardwareBack.native.js";
import { useKeyboardInset } from "./useKeyboardInset.native.js";

// Free space above and below the panel: status bar or island, and a navigation bar the keyboard height omits.
const GUTTER = 64;
// In a low window, such as landscape with a keyboard, the panel takes nearly all of it and scrolls.
const LOW_WINDOW = 360;
const LOW_GUTTER = 8;
const MIN_PANEL_HEIGHT = 120;

function maxPanelHeight(available: number): number {
  const gutter = available < LOW_WINDOW ? LOW_GUTTER : GUTTER;
  // The minimum never pushes the panel past the free area.
  return Math.max(0, Math.min(available, Math.max(available - 2 * gutter, MIN_PANEL_HEIGHT)));
}

export function Dialog(props: DialogProps): ReactElement {
  useHardwareBack(props.open, () => props.onOpenChange(false));
  const keyboard = useKeyboardInset();
  const window = useWindowDimensions();
  return (
    <DialogFrame
      {...props}
      // The layout is centered, so a bottom margin of the keyboard height keeps the panel above it.
      panel={{ maxHeight: maxPanelHeight(window.height - keyboard), marginBottom: keyboard }}
    />
  );
}
