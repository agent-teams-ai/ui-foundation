// Control without the adapter: the same form from Tamagui primitives as a product would first write it.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Button, Dialog, Input, TamaguiProvider, Text, XStack, YStack } from "tamagui";
import { messages } from "./messages";
import { config } from "./tamagui.config";

const text = messages.en;
function Plain() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState(0);
  function save() {
    if (!draft.trim()) { setError(text.required); return; }
    setError("");
    setAttempts(count => count + 1);
  }
  return <TamaguiProvider config={config} disableInjectCSS defaultTheme="fixtureDark" isSubtreeRoot><YStack role="main" padding={12} gap={12} backgroundColor="$surface">
    <Text color="$text" testID="attempts">{attempts}</Text>
    <Dialog modal open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild><Button>{text.open}</Button></Dialog.Trigger>
      <Dialog.Portal><Dialog.Overlay /><Dialog.Content>
        <Dialog.Title>{text.title}</Dialog.Title><Dialog.Description>{text.description}</Dialog.Description>
        <Text>{text.label}</Text>
        <Input value={draft} onChangeText={setDraft} onSubmitEditing={save} />
        {error ? <Text>{error}</Text> : <Text>{text.hint}</Text>}
        <XStack gap={8}><Button onPress={() => setOpen(false)}>{text.cancel}</Button><Button onPress={save}>{text.save}</Button></XStack>
      </Dialog.Content></Dialog.Portal>
    </Dialog>
  </YStack></TamaguiProvider>;
}
const root = document.getElementById("root");
if (!root) throw new Error("missing root");
createRoot(root).render(<Plain />);
