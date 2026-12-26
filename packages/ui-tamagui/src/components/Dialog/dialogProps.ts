import type { ReactElement, ReactNode } from "react";

/** The product owns the open state and texts, and decides whether a close request is accepted. */
export interface DialogProps {
  readonly open: boolean;
  /** Also receives Escape, a press outside and Android Back. Keep `open` to refuse. */
  readonly onOpenChange: (open: boolean) => void;
  /**
   * Opens the dialog and gets focus back after closing. Must be one element that passes `ref`, `onPress`
   * and `aria-*` on to its button, like the shared `Button`. Without a trigger, focus returns to where it
   * was before opening. In native that is only a text field: the position of a screen reader is not known.
   * A removed trigger is never focused. Native dialogs use a separate modal window.
   */
  readonly trigger?: ReactElement | undefined;
  readonly title: string;
  readonly description: string;
  readonly children: ReactNode;
  readonly actions: ReactNode;
}
