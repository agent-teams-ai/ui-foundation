import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AccessibilityInfo, TextInput, type HostInstance } from "react-native";

/**
 * After opening, moves the screen reader to the title, or to a field of the dialog that the product focused.
 * The dialog is not a native window, so the system does not do it, and the primitive moves focus only on
 * the web. Returns the `ref` for the title.
 */
export function useScreenReaderEntry(open: boolean): (title: HostInstance | null) => void {
  // State, because the portal can mount the title after the effects of the update that opened the dialog.
  const [title, setTitle] = useState<HostInstance | null>(null);
  const previousField = useRef<HostInstance | null>(null);
  // Before the passive effects in which a product may focus a field of the dialog.
  useLayoutEffect(() => {
    if (open) {
      previousField.current = TextInput.State.currentlyFocusedInput() ?? null;
    }
  }, [open]);
  useEffect(() => {
    if (!open || title === null) {
      return;
    }
    // React Native sends the event at once, but creates the native views at the end of the current task.
    const frame = requestAnimationFrame(() => {
      const field = TextInput.State.currentlyFocusedInput() ?? null;
      const focusedByProduct = field !== null && field !== previousField.current;
      AccessibilityInfo.sendAccessibilityEvent(focusedByProduct ? field : title, "focus");
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [open, title]);
  return setTitle;
}
