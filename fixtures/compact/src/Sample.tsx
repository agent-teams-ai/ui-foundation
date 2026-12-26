import { TamaguiProvider } from "tamagui";
import Editor, { type SampleProps } from "./Editor";
import { config, stylesInstalled } from "./ui";

export type { SampleProps, ThemeName } from "./Editor";

/** Standalone Host entry. Embedded consumers import Editor instead. */
export default function Sample(props: SampleProps) {
  return (
    <TamaguiProvider
      config={config}
      disableInjectCSS={stylesInstalled}
      defaultTheme={props.initialTheme ?? "compactDark"}
      isSubtreeRoot
    >
      <meta name="ui-theme-owner" content="compact-fixture" />
      <Editor {...props} />
    </TamaguiProvider>
  );
}
