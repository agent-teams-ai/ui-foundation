import { useRef, type ReactElement, type Ref } from "react";
import { DialogFrame } from "./DialogFrame.js";
import type { DialogProps } from "./dialogProps.js";
import { keepFocusDuringPress, useFocusReturn } from "./useFocusReturn.js";
import { useTabGuard } from "./useTabGuard.js";

export function Dialog(props: DialogProps): ReactElement {
  const content = useRef<HTMLElement>(null);
  const trigger = useRef<unknown>(null);
  useTabGuard(props.open, content);
  const returnFocus = useFocusReturn(props.open);
  return (
    <DialogFrame
      {...props}
      triggerRef={trigger}
      panel={{
        ref: content as Ref<never>,
        maxHeight: "90%",
        onPointerDownOutside: keepFocusDuringPress,
        ...(props.trigger ? {} : { onCloseAutoFocus: returnFocus }),
      }}
    />
  );
}
