import type { ReactElement, ReactNode } from "react";
import { useWindowDimensions } from "react-native";
import { Dialog as Primitive, ScrollView, YStack, isWeb } from "tamagui";
import { useHardwareBack } from "./useHardwareBack.js";
import { useKeyboardInset } from "./useKeyboardInset.js";

// Kept free above and below a native panel: status bar or island, and a navigation bar the keyboard height omits.
const NATIVE_GUTTER = 64;
// On a low window, such as landscape with a keyboard, the panel takes nearly all of it and scrolls.
const LOW_WINDOW = 360;
const LOW_GUTTER = 8;
const MIN_PANEL_HEIGHT = 120;
// The web scroller clips its content, so a focus outline at its edge needs this much room. Native draws none.
const OUTLINE_ROOM = isWeb ? 4 : 0;

function nativeMaxHeight(available: number): number {
  const gutter = available < LOW_WINDOW ? LOW_GUTTER : NATIVE_GUTTER;
  // The minimum never pushes the panel past the free area.
  return Math.max(0, Math.min(available, Math.max(available - 2 * gutter, MIN_PANEL_HEIGHT)));
}

/** The host owns open state, the operation and its decision to accept a close request. */
export interface DialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly trigger: ReactElement;
  readonly title: string;
  readonly description: string;
  readonly children: ReactNode;
  readonly actions: ReactNode;
}
export function Dialog({ open, onOpenChange, trigger, title, description, children, actions }: DialogProps): ReactElement {
  useHardwareBack(open, () => onOpenChange(false));
  const keyboard = useKeyboardInset();
  const window = useWindowDimensions();
  // In a centered layout a bottom margin of the keyboard height keeps the panel fully above it.
  const placement = isWeb ? { maxHeight: "90%" as const } : { maxHeight: nativeMaxHeight(window.height - keyboard), marginBottom: keyboard };
  return <Primitive modal open={open} onOpenChange={onOpenChange}>
    <Primitive.Trigger asChild>{trigger}</Primitive.Trigger>
    <Primitive.FocusScope loop trapped focusOnIdle={false}>
      <Primitive.Portal><Primitive.Overlay backgroundColor="rgba(0, 0, 0, 0.5)" /><Primitive.Content backgroundColor="$panel" color="$text" {...placement}>
        {/* Short viewports and large text scale must still reach every action. */}
        <ScrollView flexGrow={0} flexShrink={1} margin={-OUTLINE_ROOM} keyboardShouldPersistTaps="handled"><YStack gap={12} padding={OUTLINE_ROOM}>
          <Primitive.Title color="$text">{title}</Primitive.Title><Primitive.Description color="$muted">{description}</Primitive.Description>
          {children}{actions}
        </YStack></ScrollView>
      </Primitive.Content></Primitive.Portal>
    </Primitive.FocusScope>
  </Primitive>;
}
