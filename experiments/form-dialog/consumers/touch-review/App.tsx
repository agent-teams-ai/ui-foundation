import { useEffect, useRef, useState } from "react";
import { Button, TamaguiProvider, Text, YStack } from "tamagui";
import { Dialog, TextField, type TextFieldHandle } from "ui-form-dialog-experiment";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { messages, type ErrorKey } from "./messages";
import { scenario } from "./scenario";
import { config, dark, light } from "./tamagui.config";

// Touch product decision: controls meet the 48dp Android / 44pt iOS minimum target.
const TOUCH_TARGET = 48;

const text = messages[scenario.locale];
const { saveDelay } = scenario;

export default function Sample() {
  const [theme, setTheme] = useState<"fixtureLight" | "fixtureDark">("fixtureLight");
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
  return <TamaguiProvider config={config} disableInjectCSS defaultTheme={theme} isSubtreeRoot><SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: (theme === "fixtureLight" ? light : dark).surface }}><YStack flex={1} role="main" padding={24} gap={12} backgroundColor="$surface">
    <Text color="$text">Touch review</Text><Text color="$text" testID="saved-value">{value}</Text><Text color="$text" testID="attempts">{attempts}</Text>
    <Dialog open={open} onOpenChange={setDialog} trigger={<Button minHeight={TOUCH_TARGET}>{text.open}</Button>} title={text.title} description={text.description} actions={<YStack gap={8}>
      {/* The button keeps its name; progress is announced separately. */}
      <Text role="status" aria-live="polite" color="$muted">{pending ? text.saving : ""}</Text>
      <Button minHeight={TOUCH_TARGET} disabled={pending} onPress={() => setDialog(false)}>{text.cancel}</Button>
      <Button minHeight={TOUCH_TARGET} aria-busy={pending} disabled={pending} onPress={() => { void save(); }}>{text.save}</Button>
    </YStack>}>
      <TextField ref={field} onSubmit={() => { void save(); }} label={text.label} value={draft} onChange={setDraft} hint={text.hint} error={error && text[error]} disabled={pending} />
      <Button minHeight={TOUCH_TARGET} onPress={() => setTheme(theme === "fixtureLight" ? "fixtureDark" : "fixtureLight")}>{text.switchTheme}</Button>
    </Dialog>
  </YStack></SafeAreaView></SafeAreaProvider></TamaguiProvider>;
}
