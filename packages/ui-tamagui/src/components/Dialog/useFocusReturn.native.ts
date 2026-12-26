import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { AccessibilityInfo, Platform, TextInput, type HostInstance } from "react-native";

/**
 * After closing, moves the screen reader to the trigger. Without a trigger, focus goes back to the
 * field that had it before opening. Where the screen reader was before cannot be asked in native.
 */
export function useFocusReturn(open: boolean, trigger: RefObject<unknown> | undefined): () => void {
  const field = useRef<HostInstance | null>(null);
  const destination = useRef<HostInstance | null>(null);
  const active = useRef(false);
  const pending = useRef(false);
  const frame = useRef<number | null>(null);
  const restore = useCallback(() => {
    if (active.current || !pending.current) {
      return;
    }
    pending.current = false;
    const target = destination.current;
    if (target?.isConnected === true) {
      AccessibilityInfo.sendAccessibilityEvent(target, "focus");
    } else if (field.current?.isConnected === true) {
      field.current.focus();
      AccessibilityInfo.sendAccessibilityEvent(field.current, "focus");
    }
  }, []);
  // Before the passive effects in which a product may focus a field of the dialog.
  useLayoutEffect(() => {
    const opening = open && !active.current;
    active.current = open;
    if (opening) {
      field.current = TextInput.State.currentlyFocusedInput() ?? null;
      destination.current = (trigger?.current as HostInstance | null | undefined) ?? null;
      pending.current = true;
    }
  }, [open, trigger]);
  useEffect(() => {
    // iOS reports actual native dismissal; Android removes the window with this commit.
    if (!open && Platform.OS !== "ios") {
      frame.current = requestAnimationFrame(restore);
    }
    return () => {
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
      }
    };
  }, [open, restore]);
  useEffect(
    () => () => {
      active.current = false;
      // Handles removing an open dialog. Disconnected triggers are never focused.
      requestAnimationFrame(restore);
    },
    [restore],
  );
  return restore;
}
