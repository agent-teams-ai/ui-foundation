import { Button, Dialog, TextField, type TextFieldHandle } from "@agent-teams/ui-tamagui";
import { useEffect, useRef, useState } from "react";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { TamaguiProvider, Text, YStack } from "tamagui";
import Gallery from "./Gallery";
import { NativeDialogCases } from "./src/NativeDialogCases";
import { messages, type ErrorKey } from "./messages";
import { scenario } from "./scenario";
import { config, dark, light, stylesInstalled } from "./ui";

const text = messages[scenario.locale];
const gallery = scenario.view === "gallery";

function Sample({ onSwitchTheme }: { readonly onSwitchTheme: () => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("Initial value");
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<ErrorKey>();
  const [pending, setPending] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const busy = useRef(false); // state is too late for the second of two quick presses
  const field = useRef<TextFieldHandle>(null);

  useEffect(() => {
    if (error && !pending) {
      field.current?.focus();
    }
  }, [error, pending]);

  function setDialog(next: boolean) {
    // A save cannot be taken back, so Cancel, Escape and Back wait for its result.
    if (busy.current && !next) {
      return;
    }
    if (next) {
      setDraft(value);
      setError(undefined);
    }
    setOpen(next);
  }
  async function save() {
    if (busy.current) {
      return;
    }
    if (!draft.trim()) {
      setError("required");
      field.current?.focus();
      return;
    }
    busy.current = true;
    setPending(true);
    setError(undefined);
    setAttempts((count) => count + 1);
    await new Promise<void>((resolve) => {
      setTimeout(resolve, scenario.saveDelay);
    });
    busy.current = false;
    setPending(false);
    if (draft.trim() === "reject") {
      setError("rejected");
      return;
    }
    setValue(draft.trim());
    setOpen(false);
  }

  return (
    <YStack flex={1} role="main" p={24} gap={12} backgroundColor="surface">
      <Text render="h1" color="text">
        Touch review
      </Text>
      <Text color="text" testID="saved-value">
        {value}
      </Text>
      <Text color="offline" testID="attempts">
        {attempts}
      </Text>
      <Dialog
        open={open}
        onOpenChange={setDialog}
        trigger={<Button size="lg" label={text.open} />}
        title={text.title}
        description={text.description}
        actions={
          <YStack gap={8}>
            {/* The button keeps its name; progress is announced separately. */}
            <Text role="status" aria-live="polite" color="muted">
              {pending ? text.saving : ""}
            </Text>
            <Button
              size="lg"
              label={text.cancel}
              disabled={pending}
              onPress={() => setDialog(false)}
            />
            <Button
              size="lg"
              tone="primary"
              label={text.save}
              pending={pending}
              disabled={pending && scenario.disableAll}
              onPress={() => void save()}
            />
          </YStack>
        }
      >
        <TextField
          ref={field}
          size="lg"
          label={text.label}
          value={draft}
          onChange={setDraft}
          hint={text.hint}
          error={error && text[error]}
          readOnly={pending}
          disabled={pending && scenario.disableAll}
          onSubmit={() => void save()}
        />
        <Button size="lg" label={text.switchTheme} onPress={onSwitchTheme} />
      </Dialog>
    </YStack>
  );
}

export default function App() {
  const [theme, setTheme] = useState(scenario.theme);
  const surface = (theme === "touchLight" ? light : dark).surface;
  return (
    <TamaguiProvider
      config={config}
      disableInjectCSS={stylesInstalled}
      defaultTheme={theme}
      isSubtreeRoot
    >
      <SafeAreaProvider>
        {/* The gallery scrolls behind the bottom bar and the keyboard, so nothing makes it shorter for them. */}
        <SafeAreaView
          edges={gallery ? ["top", "left", "right"] : ["top", "right", "bottom", "left"]}
          style={{ flex: 1, backgroundColor: surface }}
        >
          {scenario.view === "native-dialog" ? (
            <NativeDialogCases />
          ) : gallery ? (
            <Gallery />
          ) : (
            <Sample
              onSwitchTheme={() => setTheme(theme === "touchLight" ? "touchDark" : "touchLight")}
            />
          )}
        </SafeAreaView>
      </SafeAreaProvider>
    </TamaguiProvider>
  );
}
