import { Button, Dialog, TextField, type TextFieldHandle } from "@agent-teams/ui-tamagui";
import { useEffect, useRef, useState } from "react";
import { TamaguiProvider, Text, XStack, YStack } from "tamagui";
import { messages, type ErrorKey, type Locale } from "./messages";
import { config, stylesInstalled } from "./ui";

export type ThemeName = "compactLight" | "compactDark";
export interface SampleProps {
  readonly heading?: string;
  readonly landmark?: "main" | "region";
  readonly initialTheme?: ThemeName;
  readonly locale?: Locale;
  readonly saveDelay?: number;
  /** The careless variant: every control that can have focus is disabled during a save. */
  readonly disableAll?: boolean;
}

export default function Sample({
  heading = "Compact editor",
  initialTheme = "compactDark",
  landmark = "main",
  locale = "en",
  saveDelay = 250,
  disableAll = false,
}: SampleProps) {
  const text = messages[locale];
  const [theme, setTheme] = useState(initialTheme);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("Initial value");
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<ErrorKey>();
  const [pending, setPending] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const busy = useRef(false); // state is too late for the second of two quick presses
  const generation = useRef(0);
  const field = useRef<TextFieldHandle>(null);

  useEffect(() => {
    if (error && !pending) {
      field.current?.focus();
    }
  }, [error, pending]);

  function setDialog(next: boolean) {
    // A save cannot be taken back, so a close request waits for its result.
    if (busy.current && !next) {
      return;
    }
    generation.current++;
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
    const token = generation.current;
    await new Promise<void>((resolve) => {
      setTimeout(resolve, saveDelay);
    });
    if (generation.current !== token) {
      return;
    }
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
    <TamaguiProvider
      config={config}
      disableInjectCSS={stylesInstalled}
      defaultTheme={theme}
      isSubtreeRoot
    >
      <YStack role={landmark} aria-label={heading} p={12} gap={12} backgroundColor="surface">
        <Text render="h1" color="text">
          {heading}
        </Text>
        <Text color="text" testID="saved-value">
          {value}
        </Text>
        <Text color="success" testID="attempts">
          {attempts}
        </Text>
        <Dialog
          open={open}
          onOpenChange={setDialog}
          trigger={<Button label={text.open} />}
          title={text.title}
          description={text.description}
          actions={
            <YStack gap={8}>
              {/* The button keeps its name; progress is announced separately. */}
              <Text role="status" aria-live="polite" color="muted">
                {pending ? text.saving : ""}
              </Text>
              <XStack gap={8} flexWrap="wrap" justify="flex-end">
                <Button label={text.cancel} disabled={pending} onPress={() => setDialog(false)} />
                <Button
                  tone="primary"
                  label={text.save}
                  pending={pending}
                  disabled={pending && disableAll}
                  icon={<Text color="onAccent">✓</Text>}
                  onPress={() => void save()}
                />
              </XStack>
            </YStack>
          }
        >
          <TextField
            ref={field}
            label={text.label}
            value={draft}
            onChange={setDraft}
            hint={text.hint}
            error={error && text[error]}
            readOnly={pending}
            disabled={pending && disableAll}
            onSubmit={() => void save()}
          />
          <Button
            size="sm"
            label={text.switchTheme}
            onPress={() => setTheme(theme === "compactLight" ? "compactDark" : "compactLight")}
          />
        </Dialog>
      </YStack>
    </TamaguiProvider>
  );
}
