import type { ComponentProps, ReactElement } from "react";
import { Dialog as Primitive, ScrollView, YStack } from "tamagui";
import { roleToken } from "../../theme/roleToken.js";
import { OUTLINE_OFFSET, OUTLINE_WIDTH } from "../controlSizes.js";
import type { DialogProps } from "./dialogProps.js";

// The scroller clips its content, so a focus outline or a rounded border at its edge needs room.
const OUTLINE_ROOM = OUTLINE_WIDTH + OUTLINE_OFFSET;

interface DialogFrameProps extends DialogProps {
  /** Platform properties of the panel, at least its height limit. */
  readonly panel: ComponentProps<typeof Primitive.Content>;
}

export function DialogFrame({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  children,
  actions,
  panel,
}: DialogFrameProps): ReactElement {
  return (
    <Primitive modal open={open} onOpenChange={onOpenChange}>
      {trigger ? <Primitive.Trigger asChild>{trigger}</Primitive.Trigger> : null}
      <Primitive.FocusScope loop trapped focusOnIdle={false}>
        <Primitive.Portal>
          <Primitive.Overlay backgroundColor="rgba(0, 0, 0, 0.5)" />
          <Primitive.Content width="90%" maxWidth={560} backgroundColor={roleToken("panel")} borderColor={roleToken("border")} {...panel}>
            {/* A low window and large text must still reach every action. */}
            <ScrollView flexGrow={0} flexShrink={1} margin={-OUTLINE_ROOM} keyboardShouldPersistTaps="handled">
              <YStack gap={12} padding={OUTLINE_ROOM}>
                <Primitive.Title fontFamily="heading" fontSize={20} lineHeight="28px" fontWeight="600" color={roleToken("text")}>
                  {title}
                </Primitive.Title>
                <Primitive.Description fontFamily="body" fontSize={16} lineHeight="24px" color={roleToken("muted")}>
                  {description}
                </Primitive.Description>
                {children}
                {actions}
              </YStack>
            </ScrollView>
          </Primitive.Content>
        </Primitive.Portal>
      </Primitive.FocusScope>
    </Primitive>
  );
}
