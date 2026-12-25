import type { ReactElement, Ref } from "react";
import { TextFieldFrame, type TextFieldProps } from "./TextFieldFrame.js";
import { useErrorAnnouncement } from "./useErrorAnnouncement.native.js";
import { useErrorReveal } from "./useErrorReveal.native.js";

export function TextField(props: TextFieldProps): ReactElement {
  useErrorAnnouncement(props.error);
  const { field, reveal } = useErrorReveal(props.error);
  return <TextFieldFrame {...props} frameRef={field as Ref<never>} onFocus={reveal} />;
}
