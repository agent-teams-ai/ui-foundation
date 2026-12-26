import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import { AccessibilityInfo, TextInput, type HostInstance } from "react-native";

/**
 * After opening, moves the screen reader to the title, or to a field of the dialog that the product focused.
 * Waits for the native window's onShow before moving focus. Returns the `ref` for the title.
 */
export function useScreenReaderEntry(
  open: boolean,
  panel: RefObject<HostInstance | null>,
): { readonly title: RefObject<HostInstance | null>; readonly onShow: () => void } {
  const title = useRef<HostInstance | null>(null);
  const previousField = useRef<HostInstance | null>(null);
  const active = useRef(false);
  const frame = useRef<number | null>(null);
  // Before the passive effects in which a product may focus a field of the dialog.
  useLayoutEffect(() => {
    active.current = open;
    if (open) {
      previousField.current = TextInput.State.currentlyFocusedInput() ?? null;
    }
    return () => {
      active.current = false;
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
      }
    };
  }, [open]);
  const onShow = useCallback(() => {
    if (!active.current) {
      return;
    }
    if (frame.current !== null) {
      cancelAnimationFrame(frame.current);
    }
    frame.current = requestAnimationFrame(() => {
      const field = TextInput.State.currentlyFocusedInput() ?? null;
      if (!active.current || title.current?.isConnected !== true) {
        return;
      }
      const focusedByProduct =
        field !== null &&
        field !== previousField.current &&
        panel.current?.contains(field) === true;
      AccessibilityInfo.sendAccessibilityEvent(focusedByProduct ? field : title.current, "focus");
    });
  }, [panel]);
  return { title, onShow };
}
