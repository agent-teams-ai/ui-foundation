// The touch fixture in Expo Go on an Android emulator. Usage: ADB=<adb> SERIAL=emulator-5554 node tests/native/android.ts
// Start Expo with EXPO_PUBLIC_SAVE_DELAY_MS=10000, so that Back in the last step arrives during the save.
// With EXPO_PUBLIC_VIEW=gallery it checks single controls and a dialog without a trigger instead.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const adb = (...args: string[]) =>
  execFileSync(
    process.env["ADB"] ?? "adb",
    ["-s", process.env["SERIAL"] ?? "emulator-5554", ...args],
    { encoding: "utf8" },
  );
// Red, green and blue of one screen pixel; the raw capture is a short header followed by RGBA rows.
function pixel(x: number, y: number): number[] {
  const raw = execFileSync(
    process.env["ADB"] ?? "adb",
    ["-s", process.env["SERIAL"] ?? "emulator-5554", "exec-out", "screencap"],
    { maxBuffer: 1 << 28 },
  );
  const [width, height] = [raw.readUInt32LE(0), raw.readUInt32LE(4)];
  const offset = raw.length - 4 * width * height + 4 * (y * width + x);
  return [...raw.subarray(offset, offset + 3)];
}
const dialogTitle = "Edit record label";
const density = Number(/(\d+)\s*$/.exec(adb("shell", "wm", "density").trim())![1]) / 160;
const sleep = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
interface Node {
  readonly type: string;
  readonly text: string;
  readonly label: string;
  readonly focused: boolean;
  readonly selected: boolean;
  readonly box: readonly number[];
}

function tree(): Node[] {
  adb("shell", "uiautomator", "dump", "/sdcard/u.xml");
  return [...adb("shell", "cat", "/sdcard/u.xml").matchAll(/<node [^>]*>/g)].map(([xml]) => {
    const get = (name: string) => new RegExp(` ${name}="([^"]*)"`).exec(xml)?.[1] ?? "";
    return {
      type: get("class").split(".").at(-1)!,
      text: get("text"),
      label: get("content-desc"),
      focused: get("focused") === "true",
      selected: get("selected") === "true",
      box: get("bounds").match(/\d+/g)!.map(Number),
    };
  });
}
async function waitFor(what: string, match: (nodes: Node[]) => boolean): Promise<Node[]> {
  for (let attempt = 0; attempt < 30; attempt++) {
    const nodes = tree();
    if (match(nodes)) {
      return nodes;
    }
    await sleep(1000);
  }
  throw new Error(
    `timeout: ${what}; saw ${JSON.stringify(
      tree()
        .map((node) => node.text)
        .filter(Boolean),
    )}`,
  );
}
const has = (text: string) => (nodes: Node[]) => nodes.some((node) => node.text === text);
/** Any part of the dialog, because its title can be scrolled out of view. */
const shown = (nodes: Node[]) =>
  nodes.some(
    (node) => node.type === "EditText" || node.text === dialogTitle || node.label === "Cancel",
  );
const closed = (nodes: Node[]) => has("Open editor")(nodes) && !shown(nodes);
function tap(node: Node, twice = false) {
  const [x1, y1, x2, y2] = node.box as [number, number, number, number];
  const command = `input tap ${(x1 + x2) >> 1} ${(y1 + y2) >> 1}`;
  adb("shell", twice ? `${command} & ${command}; wait` : command);
}
const button = (nodes: Node[], text: string) => {
  const node =
    nodes.find((item) => item.type === "Button" && item.label === text) ??
    nodes.find((item) => item.text === text);
  assert.ok(node, `missing ${text}`);
  return node;
};
const input = (nodes: Node[]) => {
  const node = nodes.find((item) => item.type === "EditText");
  assert.ok(node, "missing input");
  return node;
};
// The emulator keyboard can drop the first keystrokes, so typing is verified and retried.
async function replace(value: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    tap(input(tree()));
    await sleep(1500);
    adb("shell", "input", "keyevent", "KEYCODE_MOVE_END");
    adb(
      "shell",
      "input",
      "keyevent",
      ...Array<string>(input(tree()).text.length + 2).fill("KEYCODE_DEL"),
    );
    // The emulator may drop or capitalize the first keystrokes; throwaway characters absorb that.
    if (value) {
      adb("shell", "input", "text", `zz${value}`);
      await sleep(500);
      const extra = /^[zZ]*/.exec(input(tree()).text)![0].length;
      if (extra) {
        adb(
          "shell",
          "input",
          "keyevent",
          "KEYCODE_MOVE_HOME",
          ...Array<string>(extra).fill("KEYCODE_FORWARD_DEL"),
          "KEYCODE_MOVE_END",
        );
      }
    }
    await sleep(500);
    if (input(tree()).text === value) {
      return;
    }
  }
  throw new Error(`could not type ${JSON.stringify(value)}: ${input(tree()).text}`);
}

/** Scrolls the dialog until the whole button is above the keyboard, as a person would. */
async function reach(text: string): Promise<Node> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const node = tree().find((item) => item.type === "Button" && item.label === text);
    if (node && (node.box[3]! - node.box[1]!) / density >= 47.5) {
      return node;
    }
    const [x1, y1, x2] = button(tree(), "Switch theme").box as [number, number, number];
    const x = `${(x1 + x2) >> 1}`;
    adb("shell", "input", "swipe", x, `${y1 + 20}`, x, `${y1 - 230}`, "400");
    await sleep(1000);
  }
  throw new Error(`cannot reach ${text}`);
}
function keyboardTop(): number {
  const frame = /type=ime[^\n]*?frame=\[\d+,(\d+)\]\[\d+,\d+\][^\n]*?visible=true/.exec(
    adb("shell", "dumpsys", "window"),
  );
  assert.ok(frame, "the software keyboard is shown");
  return Number(frame[1]);
}
const pageField = (items: Node[]) =>
  items.find((node) => node.type === "EditText" && node.label === "Field sm");
const result = (step: string) => {
  console.log(JSON.stringify({ step, result: "PASS" }));
};

let nodes = await waitFor("home", (items) => has("Open editor")(items) || has("Controls")(items));
if (has("Controls")(nodes)) {
  tap(button(nodes, "Bold"));
  await waitFor("selected button", (items) => button(items, "Bold").selected);
  tap(button(tree(), "Bold"));
  await waitFor("button that is not selected", (items) => !button(items, "Bold").selected);
  result("a pressed button is reported as selected");

  // Without real focus there is no keyboard, even when React Native believes that the field has focus.
  tap(button(tree(), "Unlock"));
  await waitFor("focus of the unlocked field", (items) =>
    items.some((node) => node.label === "Draft" && node.focused),
  );
  await sleep(1500);
  keyboardTop();
  adb("shell", "input", "keyevent", "KEYCODE_BACK"); // hides the keyboard
  await sleep(1000);
  result("a field gets focus in the update that ends readOnly");

  nodes = tree();
  tap(pageField(nodes)!);
  await waitFor("page field focus", (items) => pageField(items)?.focused === true);
  tap(button(tree(), "Add note"));
  nodes = await waitFor("note dialog", has("Note"));
  tap(nodes.find((node) => node.type === "EditText" && node.label === "Text")!);
  await waitFor("dialog field focus", (items) =>
    items.some((node) => node.label === "Text" && node.focused),
  );
  tap(await reach("Done"));
  nodes = await waitFor("closed", (items) => !has("Note")(items));
  assert.equal(pageField(nodes)?.focused, true, "focus is back in the field of the page");
  result("without a trigger focus returns to the field that had it");

  adb("shell", "input", "keyevent", "KEYCODE_BACK"); // hides the keyboard
  const field = (label: string) => (items: Node[]) =>
    items.find((node) => node.type === "EditText" && node.label === label);
  for (let attempt = 0; attempt < 6; attempt++) {
    adb("shell", "input", "swipe", "500", "1500", "500", "500", "300");
  }
  await sleep(1000);
  tap(button(tree(), "Check code"));
  nodes = await waitFor(
    "error of the code",
    (items) => has("Enter the code")(items) && field("Code")(items)?.focused === true,
  );
  await sleep(1500);
  const error = tree().find((node) => node.text === "Enter the code")!;
  assert.ok(
    error.box[3]! <= keyboardTop() && error.box[3]! - error.box[1]! > 15 * density,
    "the keyboard covers the error",
  );
  result("the error of a focused field is above the keyboard");

  tap(field("Password")(tree())!);
  await sleep(1500);
  adb("shell", "input", "text", "Abcdefghij");
  tap(field("Email")(tree())!);
  nodes = await waitFor("one blur", has("1"));
  assert.equal(field("Password")(nodes)?.text.length, 8, "maxLength limits typing");
  result("a password is limited by maxLength, and leaving it calls onBlur once");
  process.exit();
}
const opener = button(nodes, "Open editor");
const statusBar = Number(
  /statusBars.*?frame=\[\d+,\d+\]\[\d+,(\d+)\]/.exec(adb("shell", "dumpsys", "window"))?.[1] ?? 0,
);
assert.ok(
  nodes.find((node) => node.text === "Touch review")!.box[1]! >= statusBar,
  "content under the status bar",
);
tap(button(nodes, "Open editor"));
nodes = await waitFor("dialog", has(dialogTitle));
for (const name of ["Cancel", "Save"]) {
  assert.ok(
    (button(nodes, name).box[3]! - button(nodes, name).box[1]!) / density >= 47.5,
    `${name} touch target`,
  );
}
result("layout: safe area and 48dp targets");

await replace("");
tap(await reach("Save"));
nodes = await waitFor("validation", has("A value is required"));
assert.ok(input(nodes).focused, "field is focused after a validation error");
assert.ok(has("0")(nodes), "no operation for invalid input");
const keyboard = keyboardTop();
for (const name of ["Cancel", "Save"]) {
  assert.ok((await reach(name)).box[3]! <= keyboard, `${name} is under the keyboard`);
}
result("validation keeps the dialog and focuses the field");

await replace("pending");
nodes = tree();
const [buttonX, buttonY] = button(nodes, "Switch theme").box as [number, number];
const beside = [buttonX - 12, buttonY + 20] as const; // the panel next to the button
const lightPanel = pixel(...beside);
tap(button(nodes, "Switch theme"));
await sleep(1500);
const darkPanel = pixel(...beside);
assert.ok(
  Math.min(...lightPanel) > 200 && Math.max(...darkPanel) < 100,
  `panel color ${lightPanel.join()} then ${darkPanel.join()}`,
);
assert.equal(input(tree()).text, "pending");
result("theme switch recolors the panel and keeps the draft");

await replace("reject");
adb("shell", "input", "keyevent", "KEYCODE_ENTER");
nodes = await waitFor("rejected save", has("Save failed. Try again."));
assert.equal(input(nodes).text, "reject");
assert.ok(input(nodes).focused, "the product returned focus to the field");
result("keyboard submit works, and a rejected save keeps the draft and returns focus");

await replace("saved");
tap(await reach("Save"), true);
nodes = await waitFor("saved", closed);
assert.ok(has("saved")(nodes) && has("2")(nodes), "exactly one command for a double tap");
result("double tap produces one command");

tap(button(nodes, "Open editor"));
await waitFor("dialog", has(dialogTitle));
await replace("discarded");
adb("shell", "input", "keyevent", "KEYCODE_BACK");
await sleep(1000);
if (shown(tree())) {
  adb("shell", "input", "keyevent", "KEYCODE_BACK");
} // first Back may only hide the keyboard
nodes = await waitFor("closed by Back", closed);
assert.ok(
  has("saved")(nodes) && has("Open editor")(nodes),
  "Back closes only the dialog and discards the draft",
);
result("Android Back closes without saving");

tap(button(nodes, "Open editor"));
await waitFor("dialog", has(dialogTitle));
tap(opener); // the backdrop above it takes the press
nodes = await waitFor("closed by a press outside", closed);
assert.ok(has("saved")(nodes) && has("2")(nodes), "a press outside does not save");
result("a press outside closes without saving");

tap(button(nodes, "Open editor"));
await waitFor("dialog", has(dialogTitle));
await replace("held");
adb("shell", "input", "keyevent", "KEYCODE_ENTER");
nodes = await waitFor("pending save", has("Saving…"));
assert.equal(
  input(nodes).text,
  "held",
  "the read-only field keeps its accepted value during a save",
);
adb("shell", "input", "text", "x");
await sleep(500);
assert.equal(input(tree()).text, "held", "the read-only field refuses typing");
// The first Back may only hide the keyboard, the second then reaches the dialog.
for (let press = 0; press < 2; press++) {
  adb("shell", "input", "keyevent", "KEYCODE_BACK");
  await sleep(500);
}
tap(opener);
await sleep(500);
nodes = tree();
assert.ok(
  shown(nodes) && has("Saving…")(nodes),
  "Back and a press outside keep the dialog during a save",
);
nodes = await waitFor("settled save", closed);
assert.ok(has("held")(nodes) && has("3")(nodes), "the pending save still settles once");
result(
  "during a save the field refuses edits, and Back or a press outside does not close the dialog or repeat the save",
);
