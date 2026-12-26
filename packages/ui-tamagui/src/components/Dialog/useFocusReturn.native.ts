import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { AccessibilityInfo, TextInput, type HostInstance } from "react-native";

/**
 * After closing, moves the screen reader to the trigger. Without a trigger, focus goes back to the
 * field that had it before opening. Where the screen reader was before cannot be asked in native.
 */
export function useFocusReturn(open: boolean, trigger: RefObject<unknown> | undefined): void {
  const field = useRef<HostInstance | null>(null);
  const wasOpen = useRef(false);
  // Before the passive effects in which a product may focus a field of the dialog.
  useLayoutEffect(() => {
    if (open) {
      field.current = TextInput.State.currentlyFocusedInput() ?? null;
    }
  }, [open]);
  useEffect(() => {
    const closed = wasOpen.current && !open;
    wasOpen.current = open;
    if (!closed) {
      return;
    }
    if (trigger === undefined) {
      if (field.current?.isConnected === true) {
        field.current.focus();
      }
    } else if (trigger.current !== null) {
      AccessibilityInfo.sendAccessibilityEvent(trigger.current as HostInstance, "focus");
    }
  }, [open, trigger]);
}
