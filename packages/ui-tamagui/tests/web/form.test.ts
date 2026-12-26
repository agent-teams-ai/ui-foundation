import assert from "node:assert/strict";
import { openDialog, SAVING, scenario, style, waitForFocus, type FixtureName } from "./support.ts";

scenario("validation, submit and a refused save", async ({ fixture, open }) => {
  const page = await open("/");
  const attempts = page.getByTestId("attempts");
  const { opener, dialog, field, save } = await openDialog(page, fixture.labels.en);
  await field.fill("");
  await save.click();
  await dialog.getByText("A value is required").waitFor();
  assert.equal(await field.getAttribute("aria-invalid"), "true");
  const description = await field.getAttribute("aria-describedby");
  assert.equal(await page.locator(`[id="${description}"]`).innerText(), "A value is required");
  await waitForFocus(field);

  // Enter that only confirms an IME candidate must not submit; 229 is Safari's late keydown.
  // A held key repeats, and must not submit a surrounding form either.
  await field.fill("composing");
  const defaultKept = await field.evaluate((element) => {
    const init = { key: "Enter", bubbles: true, cancelable: true };
    const late = new KeyboardEvent("keydown", init);
    Object.defineProperty(late, "keyCode", { value: 229 });
    return [
      new KeyboardEvent("keydown", { ...init, isComposing: true }),
      late,
      new KeyboardEvent("keydown", { ...init, repeat: true }),
    ].map((event) => element.dispatchEvent(event));
  });
  assert.deepEqual(defaultKept, [true, true, false]);
  assert.equal(await attempts.innerText(), "0");

  await field.fill("reject");
  await field.press("Enter");
  await dialog.getByText("Save failed. Try again.").waitFor();
  assert.equal(await field.inputValue(), "reject");
  await waitForFocus(field);

  await field.fill("saved value");
  await save.evaluate((element: HTMLElement) => {
    element.click();
    element.click();
  });
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await attempts.innerText(), "2", "a double press saves once");
  assert.equal(await page.getByTestId("saved-value").innerText(), "saved value");
  await waitForFocus(opener);
});

scenario(
  "the label moves focus to the field, and pasting does not submit",
  async ({ fixture, open }) => {
    const page = await open("/");
    const { dialog, field, save } = await openDialog(page, fixture.labels.en);
    await save.focus();
    await dialog.getByText(fixture.labels.en.field, { exact: true }).click();
    await waitForFocus(field);
    await field.fill("päste 日本 🙂");
    await field.press("ControlOrMeta+a");
    await field.press("ControlOrMeta+c");
    await field.fill("[]");
    await field.evaluate((element: HTMLInputElement) => {
      element.setSelectionRange(1, 1);
    });
    await field.press("ControlOrMeta+v");
    assert.equal(await field.inputValue(), "[päste 日本 🙂]");
    assert.equal(await page.getByTestId("attempts").innerText(), "0");
  },
);

for (const from of ["field", "button"] as const) {
  scenario(
    `focus stays on the ${from} during a save, and closing waits for its result`,
    async ({ fixture, open }) => {
      const page = await open("/?saveDelay=4000");
      const { dialog, field, cancel, save } = await openDialog(page, fixture.labels.en);
      await field.fill("reject");
      const source = from === "field" ? field : save;
      await source.press("Enter");
      const status = dialog.getByRole("status");
      await status.getByText(SAVING).waitFor();
      assert.equal(await save.getAttribute("aria-busy"), "true");
      assert.equal(await field.getAttribute("readonly"), "");
      await waitForFocus(source);
      await page.keyboard.type("ignored");
      await page.keyboard.press("Enter"); // a second submit or press
      await waitForFocus(source);
      await page.keyboard.press("Escape");
      await page.mouse.click(4, 4); // outside
      await cancel.click({ force: true });
      assert.equal(await dialog.count(), 1);
      assert.equal(await status.innerText(), SAVING, "the save was pending during all of this");
      assert.equal(await page.getByTestId("attempts").innerText(), "1");
      await dialog.getByText("Save failed. Try again.").waitFor();
      assert.equal(await field.inputValue(), "reject");
      // The refused requests are not queued. A new one closes.
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      assert.equal(await page.getByTestId("saved-value").innerText(), "Initial value");
    },
  );
}

const fonts: Record<FixtureName, readonly [string, string]> = {
  compact: ["Verdana", "Georgia"],
  touch: ["Georgia", "Georgia"],
};
scenario("theme and fonts of the product", async ({ name, fixture, open }) => {
  const page = await open("/");
  const { dialog, field, save } = await openDialog(page, fixture.labels.en);
  const main = page.locator('[role="main"]');
  const { surface, panel, nextSurface, nextPanel } = fixture.colors;
  assert.equal(await style(main, "background-color"), surface);
  assert.equal(await style(dialog, "background-color"), panel);
  assert.equal(await style(field, "background-color"), surface);
  await field.fill("kept draft");
  await field.focus();
  await dialog.getByRole("button", { name: "Switch theme" }).evaluate((element: HTMLElement) => {
    element.click();
  });
  await page.waitForFunction(
    (expected) =>
      getComputedStyle(document.querySelector('[role="main"]')!).backgroundColor === expected,
    nextSurface,
  );
  assert.equal(await style(dialog, "background-color"), nextPanel);
  assert.equal(await style(field, "background-color"), nextSurface);
  assert.equal(await field.inputValue(), "kept draft");
  await waitForFocus(field);
  const [body, heading] = fonts[name];
  for (const text of [
    field,
    save.locator("span").last(),
    dialog.getByText("Consumer-owned hint"),
  ]) {
    assert.match(await style(text, "font-family"), new RegExp(body));
  }
  assert.match(await style(dialog.getByRole("heading"), "font-family"), new RegExp(heading));
});
