import { useCallback, useEffect, useRef, type RefObject } from "react";
import {
  Keyboard,
  Platform,
  TextInput,
  type HostInstance,
  type ScrollViewInstance,
} from "react-native";
import { isFilled } from "./isFilled.js";

// Space between the error and the keyboard.
const GAP = 8;
// The error, a dialog and, on Android, the whole window get their new layout some frames after the event.
const LAYOUT_DELAY_MS = 100;

/** The closest vertical scroll view. React Native adds its methods to the element itself. */
function scrollerOf(element: HostInstance): ScrollViewInstance | null {
  for (let parent = element.parentElement; parent !== null; parent = parent.parentElement) {
    if ("scrollTo" in parent && parent.scrollWidth <= parent.clientWidth) {
      return parent as ScrollViewInstance;
    }
  }
  return null;
}

/**
 * Top of the keyboard in the coordinates of `getBoundingClientRect()`. On Android these start below the
 * status bar, while the keyboard is measured on the screen. An edge-to-edge root starts at the top of the
 * screen, so its negative `top` is the difference. Without edge-to-edge the system resizes the window, and
 * the scroll view itself ends above the keyboard.
 */
function keyboardTop(element: HostInstance): number {
  const keyboard = Keyboard.metrics() ?? null;
  if (keyboard === null) {
    return Infinity;
  }
  if (Platform.OS !== "android") {
    return keyboard.screenY;
  }
  return (
    keyboard.screenY + (element.ownerDocument?.documentElement.getBoundingClientRect().top ?? 0)
  );
}

function scrollToError(field: HostInstance): void {
  const scroller = scrollerOf(field);
  if (scroller === null) {
    return;
  }
  const box = field.getBoundingClientRect();
  const area = scroller.getBoundingClientRect();
  const bottom = Math.min(area.bottom, keyboardTop(field));
  const above = box.top - area.top;
  // Down to the error, but the top of the field stays visible when there is no room for all of it.
  const distance = above < 0 ? above : Math.max(0, Math.min(box.bottom + GAP - bottom, above));
  if (distance !== 0) {
    scroller.scrollTo({ y: scroller.scrollTop + distance, animated: true });
  }
}

/**
 * Keeps the error of a focused field above the keyboard. The system scrolls only to the caret and only when
 * the keyboard moves, so the text below the input would stay covered. `field` is the `ref` for the label,
 * the input and the error; `reveal` belongs to the focus event.
 */
export function useErrorReveal(error: string | undefined): {
  readonly field: RefObject<HostInstance | null>;
  readonly reveal: () => void;
} {
  const field = useRef<HostInstance | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reveal = useCallback(() => {
    clearTimeout(timer.current ?? undefined);
    if (!isFilled(error)) {
      return;
    }
    timer.current = setTimeout(() => {
      const focused = TextInput.State.currentlyFocusedInput() ?? null;
      if (focused !== null && field.current?.contains(focused) === true) {
        scrollToError(field.current);
      }
    }, LAYOUT_DELAY_MS);
  }, [error]);
  useEffect(() => {
    reveal();
    const shown = Keyboard.addListener("keyboardDidShow", reveal);
    return () => {
      clearTimeout(timer.current ?? undefined);
      shown.remove();
    };
  }, [reveal]);
  return { field, reveal };
}
