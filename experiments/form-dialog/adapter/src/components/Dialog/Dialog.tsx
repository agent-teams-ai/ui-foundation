import type { ReactElement, ReactNode } from "react";
import { useWindowDimensions } from "react-native";
import { Dialog as Primitive, ScrollView, YStack, isWeb } from "tamagui";
import { useHardwareBack } from "./useHardwareBack.js";
import { useKeyboardInset } from "./useKeyboardInset.js";

// Kept free above and below a native panel: status bar or island, and a navigation bar the keyboard height omits.
const NATIVE_GUTTER = 64;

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
  const placement = isWeb ? { maxHeight: "90%" as const } : { maxHeight: window.height - keyboard - 2 * NATIVE_GUTTER, marginBottom: keyboard };
  return <Primitive modal open={open} onOpenChange={onOpenChange}>
    <Primitive.Trigger asChild>{trigger}</Primitive.Trigger>
    <Primitive.FocusScope loop trapped focusOnIdle={false}>
      <Primitive.Portal><Primitive.Overlay backgroundColor="rgba(0, 0, 0, 0.5)" /><Primitive.Content backgroundColor="$panel" color="$text" {...placement}>
        {/* Short viewports and large text scale must still reach every action. */}
        <ScrollView flexGrow={0} flexShrink={1} keyboardShouldPersistTaps="handled"><YStack gap={12}>
          <Primitive.Title color="$text">{title}</Primitive.Title><Primitive.Description color="$muted">{description}</Primitive.Description>
          {children}{actions}
        </YStack></ScrollView>
      </Primitive.Content></Primitive.Portal>
    </Primitive.FocusScope>
  </Primitive>;
}
