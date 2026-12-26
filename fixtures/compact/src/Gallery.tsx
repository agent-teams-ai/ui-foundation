import { Button, Dialog, TextField, type ControlSize } from "@agent-teams/ui-tamagui";
import { useState } from "react";
import { Button as PlainButton, TamaguiProvider, Text, XStack, YStack } from "tamagui";
import type { ThemeName } from "./Sample";
import { config, stylesInstalled } from "./ui";

const sizes: readonly ControlSize[] = ["sm", "md", "lg"];
const tones = ["primary", "neutral", "danger"] as const;

export default function Gallery({ theme }: { readonly theme: ThemeName }) {
  const [value, setValue] = useState("");
  const [presses, setPresses] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [left, setLeft] = useState(0);
  const [open, setOpen] = useState(false);
  // An argument, such as an event, would show up in the count.
  const press = (...unexpected: unknown[]) =>
    setPresses((count) => count + 1 + 100 * unexpected.length);
  const icon = <Text color="text">+</Text>;
  return (
    <TamaguiProvider config={config} disableInjectCSS={stylesInstalled} defaultTheme={theme}>
      <YStack role="main" p={16} gap={12} backgroundColor="surface" minH="100vh">
        <Text render="h1" color="text">
          Controls
        </Text>
        {sizes.map((size) => (
          <XStack key={size} gap={12} items="flex-end">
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
          </XStack>
        ))}
        <XStack gap={12}>
          <Button pending label="Working" onPress={press} />
          <Button pending iconOnly icon={icon} label="Working icon" onPress={press} />
          <Button disabled label="Unavailable" onPress={press} />
          {/* Shows that the host config does change plain Tamagui controls. */}
          <PlainButton testID="plain" self="center">
            Plain
          </PlainButton>
        </XStack>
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
        <TextField label="Locked" value="Read only" readOnly onChange={press} />
        <TextField label="Off" value="Disabled" disabled onChange={press} />
        <Text testID="presses" color="text">
          {presses}
        </Text>
        <Button label="Delete" tone="danger" onPress={() => setOpen(true)} />
        {/* No trigger: the button above only sets the state. */}
        <Dialog
          open={open}
          onOpenChange={setOpen}
          title="Delete the record?"
          description="This cannot be undone."
          actions={<Button label="Keep" onPress={() => setOpen(false)} />}
        >
          {null}
        </Dialog>
      </YStack>
    </TamaguiProvider>
  );
}
