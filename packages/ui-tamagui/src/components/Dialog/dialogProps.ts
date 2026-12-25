import type { ReactElement, ReactNode } from "react";

/** The product owns the open state and texts, and decides whether a close request is accepted. */
export interface DialogProps {
  readonly open: boolean;
  /** Also receives Escape, a press outside and Android Back. Keep `open` to refuse. */
  readonly onOpenChange: (open: boolean) => void;
  /** Gets focus back after closing. Without it, focus returns to where it was before opening. */
  readonly trigger?: ReactElement | undefined;
  readonly title: string;
  readonly description: string;
  readonly children: ReactNode;
  readonly actions: ReactNode;
}
