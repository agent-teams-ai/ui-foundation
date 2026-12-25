import type { ReactElement } from "react";
import { TextField as Field, type TextFieldProps } from "./TextField.js";
import { useErrorAnnouncement } from "./useErrorAnnouncement.native.js";

export function TextField(props: TextFieldProps): ReactElement {
  useErrorAnnouncement(props.error);
  return <Field {...props} />;
}
