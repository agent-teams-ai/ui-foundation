import { useEffect, type RefObject } from "react";

/** Open dialogs, the last one on top. */
const stack: RefObject<HTMLElement | null>[] = [];

function tabbable(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>("*")].filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(":disabled") &&
      element.checkVisibility({ visibilityProperty: true }),
  );
}

/**
 * Keeps Tab inside when nothing has focus. The primitive only wraps Tab at the first and last control,
 * so when the focused control becomes disabled, or a disabled one is pressed, the browser would
 * go on from that place in the document and reach the page behind the dialog.
 */
export function useTabGuard(open: boolean, content: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (!open) {
      return;
    }
    stack.push(content);
    const onKeyDown = (event: KeyboardEvent) => {
      const panel = content.current;
      if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      if (event.defaultPrevented || panel === null || stack.at(-1) !== content) {
        return;
      }
      const active = document.activeElement;
      // Focus elsewhere, for example in a menu opened from the dialog, is not ours to move.
      const lost =
        active === null ||
        active === document.body ||
        active === panel ||
        active.matches(":disabled");
      if (!lost) {
        return;
      }
      event.preventDefault();
      const controls = tabbable(panel);
      const target = event.shiftKey ? controls.at(-1) : controls[0];
      if (target === undefined) {
        panel.tabIndex = -1;
      }
      (target ?? panel).focus();
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      stack.splice(stack.indexOf(content), 1);
    };
  }, [open, content]);
}
