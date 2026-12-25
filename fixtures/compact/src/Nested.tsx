import { Button, Dialog } from "@agent-teams/ui-tamagui";
import { useState } from "react";
import { TamaguiProvider } from "tamagui";
import type { ThemeName } from "./Sample";
import { config, stylesInstalled } from "./ui";

/** A dialog that opens another one. */
export default function Nested({ theme }: { readonly theme: ThemeName }) {
  const [outer, setOuter] = useState(false);
  const [inner, setInner] = useState(false);
  return (
    <TamaguiProvider config={config} disableInjectCSS={stylesInstalled} defaultTheme={theme}>
      <Dialog
        open={outer}
        onOpenChange={setOuter}
        trigger={<Button label="Open outer" />}
        title="Outer"
        description="Below"
        actions={<Button label="Close outer" onPress={() => setOuter(false)} />}
      >
        <Dialog
          open={inner}
          onOpenChange={setInner}
          trigger={<Button label="Open inner" />}
          title="Inner"
          description="On top"
          actions={<Button label="Close inner" onPress={() => setInner(false)} />}
        >
          {null}
        </Dialog>
      </Dialog>
    </TamaguiProvider>
  );
}
