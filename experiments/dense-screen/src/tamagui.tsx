// Shared controls from @agent-teams/ui-tamagui, everything else on Tamagui directly, as the plan tells a product to do.
import { Button, TextField } from "@agent-teams/ui-tamagui";
import { createUiConfig } from "@agent-teams/ui-tamagui/config";
import { installThemeStyles } from "@agent-teams/ui-tamagui/styles";
import type { Ref } from "react";
import { createTamagui, styled, TamaguiProvider, Text, View } from "tamagui";
import { dark, light } from "./colors";
import type { Kit } from "./kit";

const config = createTamagui(createUiConfig({ themes: { light, dark } }));
type Config = typeof config;
declare module "tamagui" {
  interface TamaguiCustomConfig extends Config {}
}
const stylesInstalled = installThemeStyles("dense-screen", () => config.getCSS());

const Page = styled(View, { h: "calc(100vh - 24px)", backgroundColor: "surface" });
const Bar = styled(View, { flexDirection: "row", items: "flex-end", gap: 8, p: 8 });
const Panes = styled(View, { flexDirection: "row", flex: 1, minH: 0 });
const Pane = styled(View, {
  minW: 0,
  backgroundColor: "panel",
  variants: { fill: { true: { flex: 1 } } } as const,
});
const Splitter = styled(View, { w: 6, cursor: "web:col-resize", backgroundColor: "border hover:focus" });
const Scroll = styled(View, { h: "100%", overflow: "auto" });
const Spacer = styled(View, { position: "relative" });
// Rows are placed with `top`: Tamagui turns a `transform` in `style` into a new CSS rule for each position.
const Row = styled(View, {
  position: "absolute",
  l: 0,
  r: 0,
  flexDirection: "row",
  items: "center",
  gap: 8,
  px: 8,
  borderWidth: 0,
  borderBottomWidth: 1,
  borderStyle: "solid",
  borderColor: "border",
  backgroundColor: "hover:surface",
  variants: { selected: { true: { backgroundColor: "surface" } }, leaf: { true: { pl: 24 } } } as const,
});
const Cell = styled(Text, {
  color: "text",
  fontFamily: "body",
  fontSize: 13,
  lineHeight: "18px",
  numberOfLines: 1,
  variants: {
    column: { sm: { w: 44 }, md: { w: 72 }, grow: { flex: 1, minW: 0 } },
    muted: { true: { color: "muted" } },
  } as const,
});
const TagFrame = styled(View, { borderWidth: 1, borderStyle: "solid", borderColor: "controlBorder", rounded: 4, px: 4 });
const TagText = styled(Text, { color: "muted", fontFamily: "body", fontSize: 11, lineHeight: "16px" });
const Dot = styled(View, {
  w: 10,
  h: 10,
  rounded: 5,
  variants: {
    state: {
      running: { backgroundColor: "accent" },
      queued: { backgroundColor: "border" },
      blocked: { backgroundColor: "controlBorder" },
      failed: { backgroundColor: "danger" },
      done: { backgroundColor: "muted" },
    },
  } as const,
});
const Track = styled(View, { w: 48, h: 6, rounded: 3, overflow: "hidden", backgroundColor: "border" });
const Fill = styled(View, { h: 6, backgroundColor: "accent" });

export const kit: Kit = {
  Root: ({ theme, children }) => (
    <TamaguiProvider config={config} disableInjectCSS={stylesInstalled} defaultTheme={theme} isSubtreeRoot>
      <Page>{children}</Page>
    </TamaguiProvider>
  ),
  Bar,
  Panes,
  Pane,
  Splitter: ({ testID, onPointerDown }) => <Splitter testID={testID} onPointerDown={onPointerDown as never} />,
  Scroll: ({ ref, ...props }) => <Scroll ref={ref as Ref<never>} {...props} />,
  Spacer,
  Row,
  TreeRow: Row,
  Cell,
  Tag: ({ children }) => (
    <TagFrame>
      <TagText>{children}</TagText>
    </TagFrame>
  ),
  Badge: Dot,
  Meter: ({ value }) => (
    <Track>
      <Fill style={{ width: `${value}%` }} />
    </Track>
  ),
  Button: ({ label, icon, primary, pressed, testID, onPress }) => (
    <Button
      size="sm"
      label={label}
      iconOnly={icon !== undefined}
      icon={icon && <Text color={pressed ? "accent" : "text"}>{icon}</Text>}
      tone={primary ? "primary" : "neutral"}
      aria-pressed={pressed}
      testID={testID}
      onPress={onPress}
    />
  ),
  TextField: (props) => <TextField size="sm" {...props} />,
};
