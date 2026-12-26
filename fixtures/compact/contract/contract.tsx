// Compiled, never run. Checks every public type except `/config` without `skipLibCheck`:
// a Tamagui or React Native type in the public API would fail here.
import {
  Button,
  Dialog,
  TextField,
  type ButtonHandle,
  type ControlSize,
  type TextFieldHandle,
} from "@agent-teams/ui-tamagui";
import { installThemeStyles } from "@agent-teams/ui-tamagui/styles";
import { toTamaguiTheme } from "@agent-teams/ui-tamagui/theme";
import type { Theme } from "@agent-teams/ui-theme";
import { createRef } from "react";

declare const theme: Theme;
const button = createRef<ButtonHandle>();
const field = createRef<TextFieldHandle>();
const size: ControlSize = "lg";
const change = (_value: string): void => {};

export const installed: boolean = installThemeStyles("compact-fixture", () => "");
export const converted: string = toTamaguiTheme({ ...theme, success: "#17663a" }).success;

export const accepted = [
  <Button label="Save" />,
  <Button
    ref={button}
    label="Save"
    onPress={() => {}}
    icon={<b />}
    iconOnly
    tone="danger"
    size={size}
    pending
    disabled
    testID="save"
  />,
  <Button
    label="Save"
    onPress={undefined}
    icon={undefined}
    iconOnly={undefined}
    tone={undefined}
    size={undefined}
    pending={undefined}
    disabled={undefined}
    testID={undefined}
    ref={undefined}
  />,
  <TextField label="Name" value="" onChange={change} />,
  <TextField
    ref={field}
    label="Name"
    value=""
    onChange={change}
    hint=""
    error=""
    placeholder=""
    disabled
    readOnly
    onSubmit={() => {}}
    size="sm"
    testID="name"
  />,
  <TextField
    label="Name"
    value=""
    onChange={change}
    hint={undefined}
    error={undefined}
    placeholder={undefined}
    disabled={undefined}
    readOnly={undefined}
    onSubmit={undefined}
    size={undefined}
    testID={undefined}
    ref={undefined}
  />,
  <TextField
    label="Password"
    value=""
    onChange={change}
    type="password"
    autoComplete="current-password"
    maxLength={64}
    onBlur={() => {}}
  />,
  <TextField
    label="Name"
    value=""
    onChange={change}
    type={undefined}
    autoComplete={undefined}
    maxLength={undefined}
    onBlur={undefined}
  />,
  <Dialog open onOpenChange={(open: boolean) => void open} title="" description="" actions={null}>
    {null}
  </Dialog>,
  <Dialog
    open
    onOpenChange={() => {}}
    trigger={<Button label="Open" />}
    title=""
    description=""
    actions={null}
  >
    {null}
  </Dialog>,
];

export const rejected = [
  // @ts-expect-error The accessible name is required.
  <Button onPress={() => {}} />,
  // @ts-expect-error The name is text.
  <Button label={<b />} />,
  // @ts-expect-error No such tone.
  <Button label="Save" tone="success" />,
  // @ts-expect-error No such size.
  <Button label="Save" size="xl" />,
  // @ts-expect-error No event is passed on.
  <Button label="Save" onPress={(event: string) => event} />,
  // @ts-expect-error A flag, not text.
  <Button label="Save" pending="yes" />,
  // @ts-expect-error The look is not open to style properties.
  <Button label="Save" backgroundColor="red" />,
  // @ts-expect-error The label is required.
  <TextField value="" onChange={change} />,
  // @ts-expect-error The value is text.
  <TextField label="Name" value={1} onChange={change} />,
  // @ts-expect-error The handler gets text.
  <TextField label="Name" value="" onChange={(value: number) => value} />,
  // @ts-expect-error The error is text.
  <TextField label="Name" value="" onChange={change} error />,
  // @ts-expect-error No such size.
  <TextField label="Name" value="" onChange={change} size={40} />,
  // @ts-expect-error A number field changes what is typed, so it is not offered.
  <TextField label="Name" value="" onChange={change} type="number" />,
  // @ts-expect-error A misspelled name would be ignored by the browser.
  <TextField label="Name" value="" onChange={change} autoComplete="password" />,
  // @ts-expect-error No event is passed on.
  <TextField label="Name" value="" onChange={change} onBlur={(event: string) => event} />,
  // @ts-expect-error The open state is required.
  <Dialog onOpenChange={() => {}} title="" description="" actions={null}>
    {null}
  </Dialog>,
  // @ts-expect-error The trigger is an element.
  <Dialog open onOpenChange={() => {}} trigger="Open" title="" description="" actions={null}>
    {null}
  </Dialog>,
  // @ts-expect-error The title is text.
  <Dialog open onOpenChange={() => {}} title={<b />} description="" actions={null}>
    {null}
  </Dialog>,
  // @ts-expect-error The handler gets the requested state.
  <Dialog open onOpenChange={(next: string) => next} title="" description="" actions={null}>
    {null}
  </Dialog>,
];
// @ts-expect-error The handle only moves focus.
field.current?.blur();
// @ts-expect-error A role is missing.
toTamaguiTheme({ surface: "#ffffff" });
// @ts-expect-error The CSS is read with a function.
installThemeStyles("compact-fixture", "");
// @ts-expect-error The Host must identify its style ownership.
installThemeStyles(() => "");
