// EXPO_PUBLIC_VIEW=native-dialog in the touch fixture. Requires a running Android test device.
// This checks the native accessibility tree, not the spoken output or IME composition.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const adb = (...args: string[]) =>
  execFileSync(
    process.env["ADB"] ?? "adb",
    ["-s", process.env["SERIAL"] ?? "emulator-5554", ...args],
    { encoding: "utf8" },
  );
const pause = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 300);
  });
interface Node {
  readonly text: string;
  readonly label: string;
  readonly box: readonly number[];
  readonly focused: boolean;
}
function tree(): Node[] {
  adb("shell", "uiautomator", "dump", "/sdcard/ui-modal-check.xml");
  return [...adb("shell", "cat", "/sdcard/ui-modal-check.xml").matchAll(/<node [^>]*>/gu)].map(
    ([xml]) => {
      const attribute = (name: string) =>
        new RegExp(` ${name}="([^"]*)"`, "u").exec(xml)?.[1] ?? "";
      return {
        text: attribute("text"),
        label: attribute("content-desc"),
        box: attribute("bounds").match(/\d+/gu)!.map(Number),
        focused: attribute("focused") === "true",
      };
    },
  );
}
const named = (nodes: Node[], name: string) =>
  nodes.find((node) => node.label === name || node.text === name);
async function wait(
  name: string,
  matches: (nodes: Node[]) => boolean = (nodes) => !!named(nodes, name),
) {
  for (let count = 0; count < 30; count++) {
    const nodes = tree();
    if (matches(nodes)) {
      return nodes;
    }
    await pause();
  }
  assert.fail(`Missing ${name}`);
}
function tap(name: string) {
  const node = named(tree(), name);
  assert.ok(node, `Missing ${name}`);
  const [left, top, right, bottom] = node.box as [number, number, number, number];
  adb("shell", "input", "tap", String((left + right) / 2), String((top + bottom) / 2));
}
async function reach(name: string) {
  const size = /Physical size: (\d+)x(\d+)/u.exec(adb("shell", "wm", "size"));
  assert.ok(size, "the test device reports its screen size");
  const width = Number(size[1]);
  const height = Number(size[2]);
  for (let count = 0; count < 12; count++) {
    const node = named(tree(), name);
    if (node && node.box[3]! > node.box[1]!) {
      tap(name);
      return;
    }
    adb(
      "shell",
      "input",
      "swipe",
      String(width / 2),
      String(height * 0.8),
      String(width / 2),
      String(height * 0.3),
      "400",
    );
    await pause();
  }
  assert.fail(`Cannot reach ${name} in the tall dialog`);
}
function excludes(nodes: Node[], ...names: string[]) {
  for (const name of names) {
    assert.equal(
      named(nodes, name),
      undefined,
      `${name} must be outside the modal accessibility tree`,
    );
  }
}

await wait("Native modal checks");
tap("Open modal checks");
let nodes = await wait("Review change");
excludes(nodes, "Background destructive action", "Reset dialog checks");
tap("Open nested confirmation");
nodes = await wait("Confirm change");
excludes(nodes, "Background destructive action", "Change title", "Review change");
adb("shell", "input", "keyevent", "KEYCODE_BACK");
nodes = await wait("Review change");
excludes(nodes, "Background destructive action");
tap("Change title");
tap("Reject held edit");
await wait("Input held");
adb("shell", "input", "text", "UNWANTED");
adb("shell", "input", "keyevent", "KEYCODE_DEL");
nodes = tree();
assert.ok(
  named(nodes, "Current title: Initial title"),
  "read-only insertion and deletion leave the accepted value unchanged",
);
nodes = await wait(
  "rejected edit and restored text focus",
  (items) =>
    !!named(items, "Edit refused. Review the title.") &&
    named(items, "Change title")?.focused === true,
);
// Keyboard Back can precede modal Back.
for (let count = 0; count < 2; count++) {
  adb("shell", "input", "keyevent", "KEYCODE_BACK");
  await pause();
}
nodes = await wait("Native modal checks");
assert.ok(named(nodes, "Background actions: 0"), "no background action was activated");
tap("Open modal checks");
await wait("Review change");
await reach("Remove trigger");
await reach("Remove dialog");
nodes = await wait("Native modal checks");
assert.ok(named(nodes, "Background actions: 0"), "removal does not activate the background");
tap("Reset dialog checks");
tap("Open modal checks");
await wait("Review change");
adb("shell", "input", "keyevent", "KEYCODE_BACK");
await wait("Native modal checks");
console.log(
  JSON.stringify({
    result: "PASS",
    scenario: "native modal tree isolation, nested Back, read-only and rejected-edit focus",
    spokenReaderOutput: "not checked",
    imeComposition: "not checked",
  }),
);
