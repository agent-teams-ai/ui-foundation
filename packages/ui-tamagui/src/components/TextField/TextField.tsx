import type { ReactElement } from "react";
import { TextFieldFrame, type TextFieldProps } from "./TextFieldFrame.js";

/** Validation, texts and the operation stay in the product. */
export function TextField(props: TextFieldProps): ReactElement {
  return <TextFieldFrame {...props} />;
}
