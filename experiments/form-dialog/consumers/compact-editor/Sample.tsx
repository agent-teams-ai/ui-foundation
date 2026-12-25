import { useEffect, useRef, useState } from "react";
import { Button, TamaguiProvider, Text, XStack, YStack } from "tamagui";
import { Dialog, TextField, type TextFieldHandle } from "ui-form-dialog-experiment";
import { messages, type ErrorKey, type Locale } from "./messages";
import { config } from "./tamagui.config";

export interface SampleProps {
  readonly heading?: string;
  readonly landmark?: "main" | "region";
  readonly initialTheme?: "fixtureLight" | "fixtureDark";
  readonly locale?: Locale;
  readonly saveDelay?: number;
}
export default function Sample({ heading = "Compact editor", initialTheme = "fixtureDark", landmark = "main", locale = "en", saveDelay = 250 }: SampleProps) {
  const text = messages[locale];
  const [theme, setTheme] = useState<"fixtureLight" | "fixtureDark">(initialTheme);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("Initial value");
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<ErrorKey>();
  const [pending, setPending] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const busy = useRef(false);
  const generation = useRef(0);
  const field = useRef<TextFieldHandle>(null);
  // A failed save returns the user to the field once it is enabled again.
  useEffect(() => { if (error && !pending) field.current?.focus(); }, [error, pending]);
  function setDialog(next: boolean) {
    // A save cannot be taken back, so Cancel, Escape and Back wait for its result instead of claiming a cancel.
    if (busy.current && !next) return;
    generation.current++;
    if (next) { setDraft(value); setError(undefined); }
    setOpen(next);
  }
  async function save() {
    if (busy.current) return;
    if (!draft.trim()) { setError("required"); field.current?.focus(); return; }
    busy.current = true; setPending(true); setAttempts(count => count + 1);
    const token = generation.current;
    await new Promise<void>(resolve => setTimeout(resolve, saveDelay));
    if (generation.current !== token) return;
    if (draft.trim() === "reject") { setError("rejected"); busy.current = false; setPending(false); return; }
    setValue(draft.trim()); busy.current = false; setPending(false); setOpen(false);
  }
  return <TamaguiProvider config={config} disableInjectCSS defaultTheme={theme} isSubtreeRoot><YStack role={landmark} aria-label={heading} padding={12} gap={12} backgroundColor="$surface">
    <Text color="$text">{heading}</Text><Text color="$text" testID="saved-value">{value}</Text><Text color="$text" testID="attempts">{attempts}</Text>
    <Dialog open={open} onOpenChange={setDialog} trigger={<Button>{text.open}</Button>} title={text.title} description={text.description} actions={<YStack gap={8}>
      {/* The button keeps its name; progress is announced separately. */}
      <Text role="status" aria-live="polite" color="$muted">{pending ? text.saving : ""}</Text>
      <XStack gap={8} flexWrap="wrap" justifyContent="flex-end">
        <Button flexShrink={1} disabled={pending} onPress={() => setDialog(false)}>{text.cancel}</Button>
        <Button flexShrink={1} aria-busy={pending} disabled={pending} icon={<Text aria-hidden color="$text">✓</Text>} onPress={() => { void save(); }}>{text.save}</Button>
      </XStack>
    </YStack>}>
      <Text testID="portal-theme-probe" color="$text" backgroundColor="$surface">Portal theme probe</Text>
      <TextField ref={field} onSubmit={() => { void save(); }} label={text.label} value={draft} onChange={setDraft} hint={text.hint} error={error && text[error]} disabled={pending} />
      <Button onPress={() => setTheme(theme === "fixtureLight" ? "fixtureDark" : "fixtureLight")}>{text.switchTheme}</Button>
    </Dialog>
  </YStack></TamaguiProvider>;
}

