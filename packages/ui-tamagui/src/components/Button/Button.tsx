import type { ReactElement, ReactNode, Ref } from "react";
import { isWeb, Spinner, styled, Text, View } from "tamagui";
import { roleToken } from "../../theme/roleToken.js";
import { semibold } from "../../theme/semibold.js";
import {
  controlSizes,
  DISABLED_OPACITY,
  OUTLINE_OFFSET,
  OUTLINE_WIDTH,
  type ControlSize,
} from "../controlSizes.js";

export interface ButtonHandle {
  readonly focus: () => void;
}

export interface ButtonProps {
  /** Visible text and accessible name. Stays the name with `iconOnly`. */
  readonly label: string;
  /** Called without arguments. Optional, because a `Dialog` trigger gets it from the dialog. */
  readonly onPress?: (() => void) | undefined;
  /** A ready element from the icon set of the product. Hidden from assistive technology. */
  readonly icon?: ReactNode;
  /** Hides the text. Without `icon` the text stays. */
  readonly iconOnly?: boolean | undefined;
  readonly tone?: "primary" | "neutral" | "danger" | undefined;
  readonly size?: ControlSize | undefined;
  /** Shows progress and ignores presses. Unlike `disabled`, it keeps focus. */
  readonly pending?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  readonly testID?: string | undefined;
  readonly ref?: Ref<ButtonHandle> | undefined;
  readonly "aria-haspopup"?: "dialog" | "menu" | "listbox" | "tree" | "grid" | undefined;
  readonly "aria-expanded"?: boolean | undefined;
  readonly "aria-controls"?: string | undefined;
  readonly "aria-describedby"?: string | undefined;
  readonly "aria-pressed"?: boolean | undefined;
}

// Each fill keeps a text color that `checkContrast` compared with it, also while hovered and pressed.
const textRole = { primary: "onAccent", neutral: "text", danger: "danger" } as const;

const Frame = styled(View, {
  displayName: "UiButton",
  role: "button",
  render: <button type="button" />,
  // Safari reaches a button with Tab only when it has an explicit tab index.
  tabIndex: 0,
  flexDirection: "row",
  flexShrink: 1,
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  // Text that wraps or is enlarged grows the button instead of being cut.
  paddingVertical: 0,
  borderWidth: 1,
  borderStyle: "solid",
  borderRadius: "md",
  cursor: "web:pointer",
  outlineColor: `focus-visible:${roleToken("focus")}`,
  outlineStyle: "focus-visible:solid",
  outlineWidth: `focus-visible:${OUTLINE_WIDTH}px`,
  outlineOffset: `focus-visible:${OUTLINE_OFFSET}px`,
  variants: {
    tone: {
      primary: {
        backgroundColor: roleToken("accent"),
        borderColor: `${roleToken("accent")} hover:${roleToken("text")} press:${roleToken("onAccent")}`,
      },
      neutral: {
        backgroundColor: `${roleToken("border")} hover:${roleToken("surface")} press:${roleToken("panel")}`,
        borderColor: `${roleToken("border")} hover:${roleToken("focus")} press:${roleToken("text")}`,
      },
      danger: {
        backgroundColor: `${roleToken("panel")} hover:${roleToken("surface")} press:${roleToken("surface")}`,
        borderColor: `${roleToken("danger")} press:${roleToken("text")}`,
      },
    },
  } as const,
});

/** The product chooses what the button does and says; the package owns its look, height and states. */
export function Button({
  label,
  onPress,
  icon,
  iconOnly = false,
  tone = "neutral",
  size = "md",
  pending = false,
  disabled = false,
  testID,
  ref,
  ...slot
}: ButtonProps): ReactElement {
  const metrics = controlSizes[size];
  const labelHidden = iconOnly && Boolean(icon);
  const color = roleToken(textRole[tone]);
  return (
    <Frame
      // First, so nothing a trigger adds can replace the properties below.
      {...slot}
      // React Native ignores `aria-pressed`. Its state for a chosen control is `selected`.
      {...(isWeb || slot["aria-pressed"] === undefined
        ? {}
        : { "aria-selected": slot["aria-pressed"] })}
      ref={ref as Ref<never>}
      testID={testID}
      tone={tone}
      aria-label={label}
      aria-busy={pending}
      aria-disabled={disabled || pending}
      {...(disabled
        ? {
            opacity: DISABLED_OPACITY,
            // In native these would hide the button from VoiceOver. It ignores presses without them.
            ...(isWeb
              ? {
                  render: <button type="button" disabled />,
                  tabIndex: -1 as const,
                  pointerEvents: "none" as const,
                }
              : {}),
          }
        : pending
          ? {}
          : {
              onPress:
                onPress &&
                (() => {
                  onPress();
                }),
            })}
      minHeight={metrics.height}
      minWidth={metrics.height}
      {...(labelHidden ? { width: metrics.height } : { paddingHorizontal: metrics.padding })}
    >
      {pending || Boolean(icon) ? (
        <View
          aria-hidden
          minWidth={metrics.icon}
          height={metrics.icon}
          alignItems="center"
          justifyContent="center"
        >
          {pending ? <Spinner size="small" color={color} /> : icon}
        </View>
      ) : null}
      {labelHidden ? null : (
        <Text
          flexShrink={1}
          color={color}
          {...semibold("body")}
          fontSize={metrics.fontSize}
          lineHeight={metrics.lineHeight}
          textAlign="center"
          userSelect="none"
        >
          {label}
        </Text>
      )}
    </Frame>
  );
}
