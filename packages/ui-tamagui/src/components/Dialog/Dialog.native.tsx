import { useRef, type ReactElement, type Ref } from "react";
import { useWindowDimensions } from "react-native";
import { DialogFrame } from "./DialogFrame.js";
import type { DialogProps } from "./dialogProps.js";
import { useFocusReturn } from "./useFocusReturn.native.js";
import { useHardwareBack } from "./useHardwareBack.native.js";
import { useKeyboardInset } from "./useKeyboardInset.native.js";
import { useScreenReaderEntry } from "./useScreenReaderEntry.native.js";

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
  const trigger = useRef<unknown>(null);
  const requestClose = () => props.onOpenChange(false);
  useHardwareBack(props.open, requestClose);
  useFocusReturn(props.open, props.trigger ? trigger : undefined);
  const title = useScreenReaderEntry(props.open);
  const keyboard = useKeyboardInset();
  const window = useWindowDimensions();
  return (
    <DialogFrame
      {...props}
      triggerRef={trigger}
      titleRef={title as Ref<never>}
      // The primitive reports a press outside only on the web. A screen reader uses Back or the actions.
      overlay={{ onPress: requestClose, "aria-hidden": true }}
      // The layout is centered, so a bottom margin of the keyboard height keeps the panel above it.
      panel={{ maxHeight: maxPanelHeight(window.height - keyboard), marginBottom: keyboard }}
    />
  );
}
