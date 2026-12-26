import { useEffect, useRef } from "react";
import { AccessibilityInfo } from "react-native";
import { isFilled } from "./isFilled.js";

/**
 * Reads an error aloud when it appears or changes. On the web `role="alert"` does it. In native that role
 * announces nothing, and a live region exists only on Android.
 */
export function useErrorAnnouncement(error: string | undefined): void {
  // An error that is there from the start is read with the field.
  const previous = useRef(error);
  useEffect(() => {
    if (previous.current === error) {
      return;
    }
    previous.current = error;
    // Queued, because the product may move focus to the field at the same moment.
    if (isFilled(error)) {
      AccessibilityInfo.announceForAccessibilityWithOptions(error, { queue: true });
    }
  }, [error]);
}
