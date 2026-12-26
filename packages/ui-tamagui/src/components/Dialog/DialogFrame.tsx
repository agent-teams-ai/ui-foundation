import { useEffect, type ComponentProps, type ReactElement, type Ref, type RefObject } from "react";
import { Dialog as Primitive, ScrollView, YStack } from "tamagui";
import { roleToken } from "../../theme/roleToken.js";
import { semibold } from "../../theme/semibold.js";
import { OUTLINE_OFFSET, OUTLINE_WIDTH } from "../controlSizes.js";
import type { DialogProps } from "./dialogProps.js";

// The scroller clips its content, so a focus outline or a rounded border at its edge needs room.
const OUTLINE_ROOM = OUTLINE_WIDTH + OUTLINE_OFFSET;

// Bundlers replace it. The library has no Node types.
declare const process: { readonly env: { readonly NODE_ENV?: string } };

interface DialogFrameProps extends DialogProps {
  /** Platform properties of the panel, at least its height limit. */
  readonly panel: ComponentProps<typeof Primitive.Content>;
  readonly overlay?: ComponentProps<typeof Primitive.Overlay>;
  readonly triggerRef: RefObject<unknown>;
  readonly titleRef?: Ref<never>;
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
  overlay,
  triggerRef,
  titleRef,
}: DialogFrameProps): ReactElement {
  const hasTrigger = Boolean(trigger);
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && hasTrigger && triggerRef.current === null) {
      console.warn(
        "Dialog: the trigger does not pass on `ref`. It must pass `ref`, `onPress` and `aria-*` to its button.",
      );
    }
  }, [hasTrigger, triggerRef]);
  return (
    <Primitive modal open={open} onOpenChange={onOpenChange}>
      {trigger ? (
        <Primitive.Trigger asChild ref={triggerRef as Ref<never>}>
          {trigger}
        </Primitive.Trigger>
      ) : null}
      <Primitive.FocusScope loop trapped focusOnIdle={false}>
        <Primitive.Portal>
          <Primitive.Overlay backgroundColor="rgba(0, 0, 0, 0.5)" {...overlay} />
          <Primitive.Content
            width="90%"
            maxWidth={560}
            backgroundColor={roleToken("panel")}
            borderColor={roleToken("border")}
            {...panel}
          >
            {/* A low window and large text must still reach every action. */}
            <ScrollView
              flexGrow={0}
              flexShrink={1}
              margin={-OUTLINE_ROOM}
              keyboardShouldPersistTaps="handled"
            >
              <YStack gap={12} padding={OUTLINE_ROOM}>
                <Primitive.Title
                  ref={titleRef ?? null}
                  {...semibold("heading")}
                  fontSize={20}
                  lineHeight="28px"
                  color={roleToken("text")}
                >
                  {title}
                </Primitive.Title>
                <Primitive.Description
                  fontFamily="body"
                  fontSize={16}
                  lineHeight="24px"
                  color={roleToken("muted")}
                >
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
