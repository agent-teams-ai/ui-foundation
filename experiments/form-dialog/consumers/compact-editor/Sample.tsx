import { useEffect, useRef, useState } from "react";
import { Button, TamaguiProvider, Text, YStack } from "tamagui";
import { Dialog, TextField, type TextFieldHandle } from "ui-form-dialog-experiment";
import { config } from "./tamagui.config";

export default function Sample({ heading = "Compact editor", initialTheme = "fixtureDark", landmark = "main" }: { heading?: string; landmark?: "main" | "region"; initialTheme?: "fixtureLight" | "fixtureDark" }) {
  const [theme, setTheme] = useState<"fixtureLight" | "fixtureDark">(initialTheme);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("Initial value");
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const busy = useRef(false);
  const generation = useRef(0);
  const field = useRef<TextFieldHandle>(null);
  // A failed save returns the user to the field once it is enabled again.
  useEffect(() => { if (error && !pending) field.current?.focus(); }, [error, pending]);
  function setDialog(next: boolean) {
    if (busy.current && !next) return;
    generation.current++;
    if (next) { setDraft(value); setError(""); }
    setOpen(next);
  }
  async function save() {
    if (busy.current) return;
    if (!draft.trim()) { setError("A value is required"); field.current?.focus(); return; }
    busy.current = true; setPending(true); setAttempts(count => count + 1);
    const token = generation.current;
    await new Promise<void>(resolve => setTimeout(resolve, 250));
    if (generation.current !== token) return;
    if (draft.trim() === "reject") { setError("Save failed. Try again."); busy.current = false; setPending(false); return; }
    setValue(draft.trim()); busy.current = false; setPending(false); setOpen(false);
  }
  return <TamaguiProvider config={config} disableInjectCSS defaultTheme={theme} isSubtreeRoot><YStack role={landmark} aria-label={heading} padding={12} gap={12} backgroundColor="$surface">
    <Text color="$text">{heading}</Text><Text color="$text" testID="saved-value">{value}</Text><Text color="$text" testID="attempts">{attempts}</Text>
    <Dialog open={open} onOpenChange={setDialog} trigger={<Button>Open editor</Button>} title="Rename project" description="Edit a synthetic value. The consumer owns this operation." actions={<YStack gap={8}>
      <Button disabled={pending} onPress={() => setDialog(false)}>Cancel</Button>
      <Button disabled={pending} onPress={() => { void save(); }}>{pending ? "Saving…" : "Save"}</Button>
    </YStack>}>
      <Text testID="portal-theme-probe" color="$text" backgroundColor="$surface">Portal theme probe</Text>
      <TextField ref={field} onSubmit={() => { void save(); }} label="Project name" value={draft} onChange={setDraft} hint="Consumer-owned hint" error={error || undefined} disabled={pending} />
      <Button onPress={() => setTheme(theme === "fixtureLight" ? "fixtureDark" : "fixtureLight")}>Switch theme</Button>
    </Dialog>
  </YStack></TamaguiProvider>;
}

