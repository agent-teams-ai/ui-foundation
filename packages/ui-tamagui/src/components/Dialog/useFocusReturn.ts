import { useLayoutEffect, useRef } from "react";

interface CloseFocusEvent {
  readonly cancel: () => void;
}

/** Remembers what had focus before opening. Returns the handler that gives it back. */
export function useFocusReturn(open: boolean): (event: CloseFocusEvent) => void {
  const previous = useRef<Element | null>(null);
  // Before the passive effect in which the primitive moves focus into the dialog.
  useLayoutEffect(() => {
    if (open) {
      previous.current = document.activeElement;
    }
  }, [open]);
  return (event) => {
    // The primitive would focus its trigger, and there is none.
    event.cancel();
    const target = previous.current;
    if (target instanceof HTMLElement && target.isConnected) {
      target.focus({ preventScroll: true });
    }
  };
}

/**
 * For a press outside. The dialog closes on `pointerdown` and gives focus back, and then the browser
 * handles the rest of the press and takes focus away: with `mousedown` in Chromium and Firefox,
 * without any further event in Safari.
 */
export function keepFocusDuringPress({ event }: { readonly event?: Event | undefined }): void {
  // A touch closes the dialog on `click`, when the press is over.
  if (!(event instanceof PointerEvent) || event.pointerType === "touch") {
    return;
  }
  const press = new AbortController();
  const options = { capture: true, signal: press.signal };
  let lost: EventTarget | null = null;
  document.addEventListener(
    "mousedown",
    (mouse) => {
      mouse.preventDefault();
    },
    options,
  );
  document.addEventListener("focusout", ({ target }) => (lost = target), options);
  const finish = () => {
    press.abort();
    if (
      document.activeElement === document.body &&
      lost instanceof HTMLElement &&
      lost.isConnected
    ) {
      lost.focus({ preventScroll: true });
    }
  };
  document.addEventListener("pointerup", finish, options);
  document.addEventListener("pointercancel", finish, options);
}
