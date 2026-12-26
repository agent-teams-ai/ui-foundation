import { Button, Dialog, TextField, type TextFieldHandle } from "@agent-teams/ui-tamagui";
import { useEffect, useRef, useState } from "react";
import { Text, YStack } from "tamagui";

/** A controlled device scenario, including a background action readers must never reach in a modal. */
export function NativeDialogCases() {
  const [open, setOpen] = useState(false);
  const [nested, setNested] = useState(false);
  const [mounted, setMounted] = useState(true);
  const [trigger, setTrigger] = useState(true);
  const [destroyed, setDestroyed] = useState(0);
  const [value, setValue] = useState("Initial title");
  const [held, setHeld] = useState(false);
  const [error, setError] = useState("");
  const field = useRef<TextFieldHandle>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    },
    [],
  );
  useEffect(() => {
    if (error && !held) {
      field.current?.focus();
    }
  }, [error, held]);
  return (
    <YStack flex={1} p={16} gap={12} backgroundColor="surface">
      <Text color="text" role="heading">
        Native modal checks
      </Text>
      <Button
        label="Background destructive action"
        tone="danger"
        onPress={() => setDestroyed((count) => count + 1)}
      />
      <Text color="text" testID="background-actions">
        Background actions: {destroyed}
      </Text>
      <Button
        label="Reset dialog checks"
        onPress={() => {
          setMounted(true);
          setTrigger(true);
          setNested(false);
          setOpen(false);
        }}
      />
      {mounted ? (
        <Dialog
          open={open}
          onOpenChange={setOpen}
          trigger={trigger ? <Button label="Open modal checks" /> : undefined}
          title="Review change"
          description="A long form must keep its actions reachable above the keyboard."
          actions={
            <YStack gap={12}>
              <Button label="Remove trigger" onPress={() => setTrigger(false)} />
              <Button label="Remove dialog" onPress={() => setMounted(false)} />
              <Button label="Close review" onPress={() => setOpen(false)} />
            </YStack>
          }
        >
          <TextField
            ref={field}
            label="Change title"
            testID="native-title"
            value={value}
            onChange={setValue}
            readOnly={held}
            error={error}
          />
          <Text color="text" testID="native-snapshot">
            Current title: {value}
          </Text>
          <Button
            label="Reject held edit"
            pending={held}
            onPress={() => {
              setError("");
              setHeld(true);
              timer.current = setTimeout(() => {
                setHeld(false);
                setError("Edit refused. Review the title.");
              }, 5000);
            }}
          />
          <Text color="text" testID="native-edit-state">
            {held ? "Input held" : "Input editable"}
          </Text>
          <Dialog
            open={nested}
            onOpenChange={setNested}
            trigger={<Button label="Open nested confirmation" />}
            title="Confirm change"
            description="Only this native modal should be reachable now."
            actions={<Button label="Return to review" onPress={() => setNested(false)} />}
          >
            <Text color="text">Nested confirmation content</Text>
          </Dialog>
          {Array.from({ length: 16 }, (_, index) => (
            <Text key={index} color="text">
              {index + 1}. Vérifiez les modifications avant de confirmer définitivement cette
              opération.
            </Text>
          ))}
        </Dialog>
      ) : null}
    </YStack>
  );
}
