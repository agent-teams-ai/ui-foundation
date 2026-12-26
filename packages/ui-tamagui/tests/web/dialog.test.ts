import assert from "node:assert/strict";
import type { Page } from "playwright";
import { hasFocus, openDialog, SAVING, scenario, waitForFocus } from "./support.ts";

/** Tamagui starts to listen for it in a timer after opening, which a script can outrun and a person cannot. */
async function pressOutside(page: Page): Promise<void> {
  await page.waitForTimeout(100);
  await page.mouse.click(4, 4);
}
const focusInside = (page: Page) =>
  page.evaluate(() =>
    Boolean(document.querySelector('[role="dialog"]')?.contains(document.activeElement)),
  );

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  scenario(`focus over repeated openings, motion ${reducedMotion}`, async ({ fixture, open }) => {
    const page = await open("/", { reducedMotion });
    const opener = await page.getByRole("button", { name: fixture.labels.en.open }).elementHandle();
    const dialog = page.getByRole("dialog");
    for (let cycle = 0; cycle < 10; cycle++) {
      await opener.focus();
      await page.keyboard.press("Enter");
      await dialog.waitFor();
      await page.waitForFunction(() =>
        document.querySelector("[role=dialog]")?.contains(document.activeElement),
      );
      for (let step = 0; step < 12; step++) {
        await page.keyboard.press(step < 8 ? "Tab" : "Shift+Tab");
        assert.equal(await focusInside(page), true, `cycle ${cycle}, step ${step}`);
      }
      if (cycle % 3 === 0) {
        await page.keyboard.press("Escape");
      } else if (cycle % 3 === 1) {
        await pressOutside(page);
      } else {
        await dialog.getByRole("button", { name: "Cancel" }).click();
      }
      await dialog.waitFor({ state: "hidden" });
      await page.waitForFunction((element) => document.activeElement === element, opener);
    }
    assert.notEqual(
      await page.evaluate(() => getComputedStyle(document.body).pointerEvents),
      "none",
    );
  });
}

for (const [key, mode] of [
  ["Tab", ""],
  ["Shift+Tab", ""],
  ["Tab", "&disableAll"],
  ["Shift+Tab", "&disableAll"],
] as const) {
  scenario(
    `${key} after a press on a disabled button stays in the dialog${mode}`,
    async ({ fixture, open }) => {
      const page = await open(`/?saveDelay=5000${mode}`);
      const { dialog, field, cancel, opener } = await openDialog(page, fixture.labels.en);
      await field.fill("saved");
      await field.press("Enter");
      await dialog.getByText(SAVING).waitFor();
      // A real press where Cancel is drawn.
      const box = (await cancel.boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      for (let step = 0; step < 6; step++) {
        await page.keyboard.press(key); // the first one used to reach the opener
        assert.equal(await hasFocus(opener), false, `step ${step} reached the opener`);
        assert.equal(await focusInside(page), true, `step ${step} left the dialog`);
      }
      assert.equal(await dialog.getByText(SAVING).count(), 1, "the save was still pending");
    },
  );
}

scenario("focus that is lost to nothing returns inside with Tab", async ({ fixture, open }) => {
  const page = await open("/");
  await openDialog(page, fixture.labels.en);
  for (const key of ["Tab", "Shift+Tab"]) {
    await page.evaluate(() => {
      (document.activeElement as HTMLElement).blur();
    });
    await page.keyboard.press(key);
    assert.equal(await focusInside(page), true, key);
  }
});

scenario(
  "a dialog opened from another one",
  async ({ open }) => {
    const page = await open("/?view=nested");
    const button = (name: string) => page.getByRole("button", { name, includeHidden: true });
    await button("Open outer").click();
    await waitForFocus(button("Open inner"));
    await page.keyboard.press("Enter");
    await waitForFocus(button("Close inner"));
    await page.evaluate(() => {
      (document.activeElement as HTMLElement).blur();
    });
    await page.keyboard.press("Tab");
    assert.equal(await hasFocus(button("Close inner")), true, "Tab goes to the dialog on top");
    await page.keyboard.press("Escape");
    await waitForFocus(button("Open inner"));
    await page.keyboard.press("Escape");
    await waitForFocus(button("Open outer"));
  },
  "compact",
);

scenario("without a trigger focus returns to where it was", async ({ open }) => {
  const page = await open("/?view=gallery");
  const opener = page.getByRole("button", { name: "Delete", exact: true, includeHidden: true });
  for (const close of ["Escape", "Keep", "outside"]) {
    await opener.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Delete the record?" });
    await dialog.waitFor();
    await waitForFocus(dialog.getByRole("button", { name: "Keep" }));
    if (close === "Escape") {
      await page.keyboard.press("Escape");
    } else if (close === "Keep") {
      await page.keyboard.press("Enter");
    } else {
      await pressOutside(page);
    }
    await dialog.waitFor({ state: "hidden" });
    await waitForFocus(opener);
  }
});

scenario("a trigger announces the dialog", async ({ fixture, open }) => {
  const page = await open("/");
  const opener = page.getByRole("button", { name: fixture.labels.en.open });
  assert.equal(await opener.getAttribute("aria-haspopup"), "dialog");
  assert.equal(await opener.getAttribute("aria-expanded"), "false");
  const opened = await openDialog(page, fixture.labels.en);
  assert.equal(await opened.opener.getAttribute("aria-expanded"), "true");
  assert.equal(
    await opened.opener.getAttribute("aria-controls"),
    await opened.dialog.getAttribute("id"),
  );
});

scenario(
  "two roots on a page",
  async ({ open }) => {
    const page = await open("/dual-root.html");
    const press = (selector: string) =>
      page.locator(selector).evaluate((element: HTMLElement) => {
        element.click();
      });
    const [a, b] = [page.locator("#root-a"), page.locator("#root-b")];
    const surface = (root: string, role: string) =>
      page
        .locator(`${root} [role="${role}"]`)
        .evaluate((element) => getComputedStyle(element).backgroundColor);
    const before = await surface("#root-b", "region");
    assert.notEqual(await surface("#root-a", "main"), before);

    const openerA = a.getByRole("button", { name: "Open editor", includeHidden: true });
    const openerB = b.getByRole("button", { name: "Open editor", includeHidden: true });
    const dialog = page.getByRole("dialog", { name: "Rename project" });
    await openerA.click();
    await dialog.waitFor();
    await dialog.getByRole("button", { name: "Switch theme" }).click();
    await page.waitForFunction(
      (expected) =>
        getComputedStyle(document.querySelector('#root-a [role="main"]')!).backgroundColor ===
        expected,
      before,
    );
    assert.equal(await surface("#root-b", "region"), before, "the other root keeps its theme");

    // Unmounted during a save: the late result changes nothing and the other root still works.
    await dialog.getByRole("textbox").fill("late");
    await dialog.getByRole("button", { name: "Save" }).click();
    await press("#remove-a");
    await dialog.waitFor({ state: "hidden" });
    await press("#mount-a");
    await page.waitForTimeout(400);
    assert.equal(await a.getByTestId("saved-value").innerText(), "Initial value");
    await openerB.click();
    await dialog.waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await waitForFocus(openerB);
  },
  "compact",
);
