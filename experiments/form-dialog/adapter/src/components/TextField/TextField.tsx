import { useId, useImperativeHandle, useRef, type ReactElement, type Ref } from "react";
import { Input, Text, YStack, isWeb } from "tamagui";

/** The only imperative capability a host gets: moving focus, for example to an invalid field. */
export interface TextFieldHandle {
  readonly focus: () => void;
}

/** Text, validation and operation ownership stay with the consumer. */
export interface TextFieldProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly hint?: string;
  readonly error?: string;
  readonly disabled?: boolean;
  /** Keyboard submit. Never fires while an IME composition is being confirmed. */
  readonly onSubmit?: () => void;
  readonly ref?: Ref<TextFieldHandle>;
}

interface WebKeyEvent {
  readonly key: string;
  readonly keyCode?: number;
  readonly repeat?: boolean;
  readonly nativeEvent?: { readonly isComposing?: boolean };
  readonly preventDefault: () => void;
}

// The web Input submits on any Enter: a held key, or the one that confirms an IME candidate.
// Safari ends composition before that keydown and only reports keyCode 229.
function submitProps(onSubmit: (() => void) | undefined) {
  if (onSubmit === undefined) return {};
  if (!isWeb) return { onSubmitEditing: () => onSubmit() };
  return {
    onKeyDown: (event: WebKeyEvent) => {
      if (event.key !== "Enter" || event.nativeEvent?.isComposing || event.keyCode === 229) return;
      event.preventDefault(); // a surrounding form must not submit as well
      if (!event.repeat) onSubmit();
    },
  };
}

export function TextField({ label, value, onChange, hint, error, disabled, onSubmit, ref }: TextFieldProps): ReactElement {
  const id = useId();
  const input = useRef<{ focus: () => void } | null>(null);
  useImperativeHandle(ref, () => ({ focus: () => input.current?.focus() }), []);
  const invalid = error !== undefined && error !== "";
  const description = invalid ? error : hint;
  return <YStack gap={4}>
    <Text color="$text">{label}</Text>
    <Input
      ref={(node: unknown) => { input.current = node as { focus: () => void } | null; }}
      backgroundColor="$surface" color="$text" borderColor="$border"
      aria-label={label}
      aria-invalid={invalid}
      aria-describedby={description ? id : undefined}
      // Native has no error association, so the screen reader gets the text as a hint.
      {...(isWeb || !description ? {} : { accessibilityHint: description })}
      disabled={disabled} value={value} onChangeText={onChange}
      {...submitProps(onSubmit)}
    />
    {description ? <Text color={invalid ? "$danger" : "$muted"} id={id} role={invalid ? "alert" : undefined}>{description}</Text> : null}
  </YStack>;
}
