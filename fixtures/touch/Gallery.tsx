import {
  Button,
  Dialog,
  TextField,
  type ControlSize,
  type TextFieldHandle,
} from "@agent-teams/ui-tamagui";
import { useEffect, useRef, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button as PlainButton, ScrollView, Text, YStack } from "tamagui";

const sizes: readonly ControlSize[] = ["sm", "md", "lg"];
const tones = ["primary", "neutral", "danger"] as const;

export default function Gallery() {
  const [value, setValue] = useState("");
  const [presses, setPresses] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [left, setLeft] = useState(0);
  const [open, setOpen] = useState(false);
  const [noting, setNoting] = useState(false);
  const [bold, setBold] = useState(false);
  const [codeError, setCodeError] = useState("");
  const code = useRef<TextFieldHandle>(null);
  const [locked, setLocked] = useState(true);
  const unlocked = useRef<TextFieldHandle>(null);
  // Focus in the same update that makes the field editable, as after a rejected save.
  useEffect(() => {
    if (!locked) {
      unlocked.current?.focus();
    }
  }, [locked]);
  // An argument, such as an event, would show up in the count.
  const press = (...unexpected: unknown[]) =>
    setPresses((count) => count + 1 + 100 * unexpected.length);
  const { bottom } = useSafeAreaInsets();
  const icon = <Text color="text">+</Text>;
  return (
    <ScrollView
      flex={1}
      backgroundColor="surface"
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <YStack role="main" p={16} pb={16 + bottom} gap={12}>
        <Text render="h1" color="text">
          Controls
        </Text>
        <Button size="lg" label="Delete" tone="danger" onPress={() => setOpen(true)} />
        <Button size="lg" label="Add note" onPress={() => setNoting(true)} />
        <Button size="lg" label="Bold" aria-pressed={bold} onPress={() => setBold(!bold)} />
        <Button size="lg" label="Unlock" onPress={() => setLocked(false)} />
        <TextField ref={unlocked} label="Draft" value="" onChange={press} readOnly={locked} />
        <Text testID="presses" color="text">
          {presses}
        </Text>
        {sizes.map((size) => (
          <YStack key={size} gap={12}>
            {tones.map((tone) => (
              <Button
                key={tone}
                testID={`${size}-${tone}`}
                size={size}
                tone={tone}
                label={`${tone} ${size}`}
                onPress={press}
              />
            ))}
            <Button
              testID={`${size}-icon`}
              size={size}
              iconOnly
              icon={icon}
              label={`Add ${size}`}
              onPress={press}
            />
            <TextField
              testID={`${size}-field`}
              size={size}
              label={`Field ${size}`}
              placeholder="Placeholder"
              value={value}
              onChange={setValue}
            />
          </YStack>
        ))}
        <Button pending label="Working" onPress={press} />
        <Button pending iconOnly icon={icon} label="Working icon" onPress={press} />
        <Button disabled label="Unavailable" onPress={press} />
        {/* Shows that the host config does change plain Tamagui controls. */}
        <PlainButton testID="plain">Plain</PlainButton>
        <TextField
          label="Email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={setEmail}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          maxLength={8}
          value={password}
          onChange={setPassword}
          onBlur={() => setLeft((count) => count + 1)}
        />
        <Text testID="left" color="text">
          {left}
        </Text>
        {/* As the README asks: the error first, then focus. The keyboard must not cover the error. */}
        <Button
          size="lg"
          label="Check code"
          onPress={() => {
            setCodeError("Enter the code");
            code.current?.focus();
          }}
        />
        <TextField
          ref={code}
          label="Code"
          value=""
          onChange={() => setCodeError("")}
          error={codeError}
        />
        <TextField label="Locked" value="Read only" readOnly onChange={press} />
        <TextField label="Off" value="Disabled" disabled onChange={press} />
        {/* No trigger: the first button only sets the state. */}
        <Dialog
          open={open}
          onOpenChange={setOpen}
          title="Delete the record?"
          description="This cannot be undone."
          actions={<Button size="lg" label="Keep" onPress={() => setOpen(false)} />}
        >
          {null}
        </Dialog>
        {/* Takes focus from a field of the page. */}
        <Dialog
          open={noting}
          onOpenChange={setNoting}
          title="Note"
          description="Optional."
          actions={<Button size="lg" label="Done" onPress={() => setNoting(false)} />}
        >
          <TextField size="lg" label="Text" value={value} onChange={setValue} />
        </Dialog>
      </YStack>
    </ScrollView>
  );
}
