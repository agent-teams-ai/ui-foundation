import assert from "node:assert/strict";
import { AxeBuilder } from "@axe-core/playwright";
import type { Locator, Page } from "playwright";
import { openDialog, SAVING, scenario, style, waitForFocus, type Scenario } from "./support.ts";

function luminance(color: string): number {
  const [red, green, blue] = color
    .match(/[\d.]+/gu)!
    .slice(0, 3)
    .map((part) => {
      const value = Number(part) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
function contrast(first: string, second: string): number {
  const [low, high] = [luminance(first), luminance(second)].toSorted((x, y) => x - y) as [
    number,
    number,
  ];
  return (high + 0.05) / (low + 0.05);
}
async function openGallery(open: Scenario["open"], theme: "light" | "dark"): Promise<Page> {
  const page = await open(`/?view=gallery&theme=${theme}`, {
    viewport: { width: 1280, height: 1200 },
  });
  const text = luminance(await style(page.getByRole("heading", { name: "Controls" }), "color"));
  assert.equal(text < 0.5 ? "light" : "dark", theme, "the page has the requested theme");
  return page;
}
async function assertAccessible(page: Page, state: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  assert.deepEqual(
    violations.flatMap(({ id, nodes }) =>
      nodes.map((node) => `${id}: ${node.target.join(" ")}: ${node.failureSummary}`),
    ),
    [],
    state,
  );
}

scenario("sizes do not depend on the host config", async ({ name, open }) => {
  const page = await open("/?view=gallery", { viewport: { width: 1280, height: 1200 } });
  for (const [size, height] of Object.entries({ sm: 32, md: 40, lg: 48 })) {
    for (const part of ["primary", "neutral", "danger", "icon", "field"]) {
      const box = (await page.getByTestId(`${size}-${part}`).boundingBox())!;
      assert.equal(Math.round(box.height), height, `${size} ${part}`);
      if (part === "icon") {
        assert.equal(Math.round(box.width), height, "square");
      }
    }
  }
  // The same config makes plain Tamagui buttons smaller here and larger there; the default is 38.
  const plain = (await page.getByTestId("plain").boundingBox())!.height;
  assert.ok(name === "compact" ? plain < 34 : plain > 42, `plain button ${plain}`);
});

scenario("button names, pending and disabled", async ({ open }) => {
  const page = await open("/?view=gallery");
  const presses = page.getByTestId("presses");
  const icon = page.getByRole("button", { name: "Add md", exact: true });
  assert.equal(await icon.getByText("Add md").count(), 0, "the text is hidden");
  await icon.click();
  assert.equal(await presses.innerText(), "1");
  for (const name of ["Working", "Working icon"]) {
    const pending = page.getByRole("button", { name, exact: true });
    assert.equal(await pending.getAttribute("aria-busy"), "true");
    assert.equal(await pending.getAttribute("aria-disabled"), "true");
    await pending.click({ force: true });
    await pending.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Space");
    await waitForFocus(pending);
  }
  const disabled = page.getByRole("button", { name: "Unavailable" });
  assert.equal(await disabled.isDisabled(), true);
  await disabled.click({ force: true });
  const locked = page.getByRole("textbox", { name: "Locked" });
  await locked.focus();
  await page.keyboard.type("x");
  assert.equal(await locked.inputValue(), "Read only");
  assert.equal(await page.getByRole("textbox", { name: "Off" }).isDisabled(), true);
  assert.equal(await presses.innerText(), "1");
});

const attributes = (field: Locator) =>
  field.evaluate((element) =>
    ["type", "autocomplete", "autocapitalize", "maxlength"].map((name) =>
      element.getAttribute(name),
    ),
  );
scenario("a sign-in form", async ({ open }) => {
  const page = await open("/?view=gallery");
  const email = page.getByRole("textbox", { name: "Email" });
  const password = page.getByLabel("Password");
  assert.deepEqual(await attributes(email), ["email", "username", "off", null]);
  assert.deepEqual(await attributes(password), ["password", "current-password", "off", "8"]);
  assert.deepEqual(
    await attributes(page.getByTestId("md-field")),
    ["text", null, null, null],
    "nothing is set without a reason",
  );
  await password.focus();
  await page.keyboard.type("0123456789");
  assert.equal(await password.inputValue(), "01234567");
  assert.equal(await page.getByTestId("left").innerText(), "0");
  await email.focus();
  await page.getByTestId("left").getByText("1").waitFor();
});

scenario(
  "the outline of a field is visible on the page and in a dialog",
  async ({ fixture, open }) => {
    for (const theme of ["light", "dark"] as const) {
      const page = await open(`/?theme=${theme}`);
      const { dialog, field } = await openDialog(page, fixture.labels.en);
      await dialog.getByRole("button", { name: "Cancel" }).focus();
      const outline = await style(field, "border-top-color");
      for (const [name, background] of Object.entries({
        field: await style(field, "background-color"),
        panel: await style(dialog, "background-color"),
      })) {
        assert.ok(
          contrast(outline, background) >= 3,
          `${theme}: ${outline} on ${name} ${background}`,
        );
      }
    }
  },
);

scenario("text contrast of every tone at rest, hovered and pressed", async ({ open }) => {
  for (const theme of ["light", "dark"] as const) {
    const page = await openGallery(open, theme);
    for (const tone of ["primary", "neutral", "danger"]) {
      const button = page.getByTestId(`md-${tone}`);
      const look = async () => ({
        fill: await style(button, "background-color"),
        border: await style(button, "border-top-color"),
        text: await style(button.locator("span").last(), "color"),
        opacity: await style(button, "opacity"),
      });
      await page.mouse.move(1, 1);
      const rest = await look();
      await button.hover();
      const hover = await look();
      await page.mouse.down();
      const pressed = await look();
      await page.mouse.up();
      for (const [state, { fill, text, opacity }] of Object.entries({ rest, hover, pressed })) {
        assert.ok(
          contrast(fill, text) >= 4.5 && opacity === "1",
          `${tone} ${state}: ${text} on ${fill}, opacity ${opacity}`,
        );
      }
      assert.equal(
        new Set([rest, hover, pressed].map((value) => JSON.stringify(value))).size,
        3,
        `${tone}: states look different`,
      );
    }
  }
});

scenario("axe and focus outlines in the dialog, both themes", async ({ fixture, open }) => {
  const page = await open("/?saveDelay=1500");
  await assertAccessible(page, "closed");
  const { dialog, field, cancel, save } = await openDialog(page, fixture.labels.en);
  for (const theme of ["initial", "switched"]) {
    await field.fill("value");
    await field.focus();
    const panel = await style(dialog, "background-color");
    for (const [name, control] of Object.entries({ field, cancel, save })) {
      for (
        let step = 0;
        step < 6 && !(await control.evaluate((element) => element === document.activeElement));
        step++
      ) {
        await page.keyboard.press("Tab");
      }
      await waitForFocus(control);
      const outline = await control.evaluate((element) => {
        const { outlineColor, outlineStyle, outlineWidth, outlineOffset } =
          getComputedStyle(element);
        const width = outlineStyle === "none" ? 0 : Number.parseFloat(outlineWidth);
        const room = width + Number.parseFloat(outlineOffset) - 0.5; // for rounding
        const rect = element.getBoundingClientRect();
        let clipped = false; // by an ancestor that scrolls
        for (
          let box = element.parentElement;
          box && box !== document.body;
          box = box.parentElement
        ) {
          if (getComputedStyle(box).overflowX === "visible") {
            continue;
          }
          const area = box.getBoundingClientRect();
          clipped ||=
            rect.left - room < area.left ||
            rect.right + room > area.right ||
            rect.top - room < area.top ||
            rect.bottom + room > area.bottom;
        }
        return { color: outlineColor, width, clipped };
      });
      assert.ok(outline.width >= 2, `${name} has an outline`);
      assert.equal(outline.clipped, false, `${name} outline is cut off`);
      assert.ok(contrast(outline.color, panel) >= 3, `${name} outline contrast`);
    }
    await assertAccessible(page, `${theme}: open`);
    await field.fill("");
    await save.click();
    await dialog.getByText("A value is required").waitFor();
    await assertAccessible(page, `${theme}: invalid`);
    await field.fill("reject");
    await save.click();
    await dialog.getByText(SAVING).waitFor();
    await assertAccessible(page, `${theme}: pending`);
    await dialog.getByText("Save failed. Try again.").waitFor();
    if (theme === "initial") {
      await dialog.getByRole("button", { name: "Switch theme" }).click();
      await page.waitForFunction(
        (previous) =>
          getComputedStyle(document.querySelector('[role="dialog"]')!).backgroundColor !== previous,
        panel,
      );
    }
  }
});

scenario("axe on every control", async ({ open }) => {
  for (const theme of ["light", "dark"] as const) {
    await assertAccessible(await openGallery(open, theme), theme);
  }
});
