import {
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type Ref,
} from "react";
import { Input, isWeb, Text, YStack } from "tamagui";
import { roleToken } from "../../theme/roleToken.js";
import { isFilled } from "./isFilled.js";
import {
  controlSizes,
  DISABLED_OPACITY,
  OUTLINE_WIDTH,
  type ControlSize,
} from "../controlSizes.js";

export interface TextFieldHandle {
  readonly focus: () => void;
}

/** What a browser, a password manager or the system fills in. The names are those of HTML on every platform. */
export type TextFieldAutoComplete =
  | "off"
  | "name"
  | "username"
  | "email"
  | "tel"
  | "current-password"
  | "new-password"
  | "one-time-code";

export interface TextFieldProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** Shown below the field until there is an error. */
  readonly hint?: string | undefined;
  /** Replaces the hint and marks the field invalid. An empty string is no error. */
  readonly error?: string | undefined;
  readonly placeholder?: string | undefined;
  /** `password` hides the text. The others choose the keyboard. The value is not checked. */
  readonly type?: "text" | "email" | "password" | "tel" | undefined;
  readonly autoComplete?: TextFieldAutoComplete | undefined;
  /** Longer input is cut by the platform. A longer `value` is not. */
  readonly maxLength?: number | undefined;
  readonly disabled?: boolean | undefined;
  /** Use it while saving: `disabled` would lose focus. */
  readonly readOnly?: boolean | undefined;
  /** Enter or the keyboard's submit key, but not while it confirms IME input or is held down. */
  readonly onSubmit?: (() => void) | undefined;
  /** Focus left the field, for example to validate it. */
  readonly onBlur?: (() => void) | undefined;
  readonly size?: ControlSize | undefined;
  readonly testID?: string | undefined;
  /** For example, to return to an invalid field. */
  readonly ref?: Ref<TextFieldHandle> | undefined;
}

interface WebKeyEvent {
  readonly key: string;
  readonly keyCode?: number;
  readonly repeat?: boolean;
  readonly nativeEvent?: { readonly isComposing?: boolean };
  readonly preventDefault: () => void;
}

// Tamagui's web `onSubmitEditing` fires on any Enter, so the key is handled here.
// Safari ends the composition before that keydown and only reports keyCode 229.
function submitProps(onSubmit: (() => void) | undefined) {
  if (onSubmit === undefined) {
    return {};
  }
  if (!isWeb) {
    return {
      returnKeyType: "done",
      submitBehavior: "submit",
      onSubmitEditing: () => {
        onSubmit();
      },
    } as const;
  }
  return {
    enterKeyHint: "done",
    onKeyDown: (event: WebKeyEvent) => {
      if (
        event.key !== "Enter" ||
        event.nativeEvent?.isComposing === true ||
        event.keyCode === 229
      ) {
        return;
      }
      event.preventDefault(); // a surrounding form must not submit as well
      if (event.repeat !== true) {
        onSubmit();
      }
    },
  } as const;
}

function entryProps(
  type: TextFieldProps["type"],
  autoComplete: TextFieldAutoComplete | undefined,
  maxLength: number | undefined,
) {
  // The system would change what a person types as a name for signing in.
  const verbatim = type === "email" || type === "password" || autoComplete === "username";
  return {
    ...(autoComplete === undefined ? {} : { autoComplete }),
    ...(maxLength === undefined ? {} : { maxLength }),
    ...(verbatim
      ? ({ autoCapitalize: "none", autoCorrect: isWeb ? "off" : false, spellCheck: false } as const)
      : {}),
  };
}

/**
 * Native takes focus and the keyboard away from a field that stops being editable, and Android then
 * ignores `focus()`. So a field that has focus stays editable but refuses changes until focus leaves it.
 */
function useReadOnly(
  readOnly: boolean,
  onChange: (value: string) => void,
  onBlur: (() => void) | undefined,
  onFocus: (() => void) | undefined,
) {
  const [focused, setFocused] = useState(false);
  if (isWeb) {
    return { readOnly, onChangeText: onChange, onBlur: () => onBlur?.() };
  }
  const held = readOnly && focused;
  return {
    readOnly: readOnly && !held,
    onChangeText: held ? () => {} : onChange,
    onFocus: () => {
      setFocused(true);
      onFocus?.();
    },
    onBlur: () => {
      setFocused(false);
      onBlur?.();
    },
  };
}

/**
 * Android runs a focus command before it applies the update sent with it, and React Native drops `focus()`
 * of a field that is not editable yet. So a field that has just become editable gets focus in the next frame.
 */
function useFocusHandle(ref: Ref<TextFieldHandle> | undefined, editable: boolean) {
  const input = useRef<{ focus: () => void } | null>(null);
  const ready = useRef(editable);
  // Before the effects of the product, which may call `focus()`.
  useLayoutEffect(() => {
    if (!editable) {
      ready.current = false;
      return;
    }
    const frame = requestAnimationFrame(() => {
      ready.current = true;
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [editable]);
  useImperativeHandle(ref, () => {
    const focus = () => input.current?.focus();
    return { focus: () => (isWeb || ready.current ? focus() : void requestAnimationFrame(focus)) };
  }, []);
  return input;
}

interface TextFieldFrameProps extends TextFieldProps {
  /** The label, the input and the text below it. */
  readonly frameRef?: Ref<never>;
  /** Only called in native. */
  readonly onFocus?: () => void;
}

export function TextFieldFrame({
  label,
  value,
  onChange,
  hint,
  error,
  placeholder,
  type = "text",
  autoComplete,
  maxLength,
  disabled = false,
  readOnly = false,
  onSubmit,
  onBlur,
  size = "md",
  testID,
  ref,
  frameRef,
  onFocus,
}: TextFieldFrameProps): ReactElement {
  const id = useId();
  const editing = useReadOnly(readOnly, onChange, onBlur, onFocus);
  const input = useFocusHandle(ref, !disabled && !editing.readOnly);
  const metrics = controlSizes[size];
  const invalid = isFilled(error);
  const description = invalid ? error : hint;
  const described = isFilled(description);
  const descriptionId = `${id}-description`;
  const text = { fontFamily: "body", fontSize: 14, lineHeight: "20px" } as const;
  return (
    <YStack ref={frameRef ?? null} gap={4}>
      <Text
        {...text}
        color={roleToken("text")}
        {...(isWeb ? { render: <label htmlFor={id} /> } : {})}
      >
        {label}
      </Text>
      <Input
        ref={(node: unknown) => {
          input.current = node as { focus: () => void } | null;
        }}
        id={id}
        testID={testID}
        aria-invalid={invalid}
        aria-describedby={described ? descriptionId : undefined}
        // Native cannot refer to other elements, so the name and the description are repeated.
        {...(isWeb
          ? {}
          : { "aria-label": label, ...(described ? { accessibilityHint: description } : {}) })}
        value={value}
        placeholder={placeholder}
        placeholderTextColor={roleToken("muted")}
        type={type}
        {...entryProps(type, autoComplete, maxLength)}
        disabled={disabled}
        {...editing}
        {...submitProps(onSubmit)}
        minHeight={metrics.height}
        paddingVertical={0}
        paddingHorizontal={metrics.padding}
        borderWidth={1}
        borderRadius="md"
        fontFamily="body"
        fontSize={metrics.fontSize}
        // A line height moves the text off the middle of a native field.
        {...(isWeb ? { lineHeight: metrics.lineHeight } : {})}
        color={roleToken("text")}
        backgroundColor={roleToken("surface")}
        borderColor={
          invalid
            ? roleToken("danger")
            : `${roleToken("controlBorder")} hover:${roleToken("focus")} focus:${roleToken("focus")}`
        }
        outlineColor={`focus-visible:${roleToken("focus")}`}
        outlineStyle="focus-visible:solid"
        outlineWidth={`focus-visible:${OUTLINE_WIDTH}px`}
        opacity={disabled ? DISABLED_OPACITY : 1}
      />
      {described ? (
        <Text
          {...text}
          id={descriptionId}
          color={roleToken(invalid ? "danger" : "muted")}
          {...(invalid ? { role: "alert" } : {})}
        >
          {description}
        </Text>
      ) : null}
    </YStack>
  );
}
