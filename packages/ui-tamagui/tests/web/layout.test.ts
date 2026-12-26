import assert from "node:assert/strict";
import type { Locator } from "playwright";
import { openDialog, scenario } from "./support.ts";

const inWindow = (locator: Locator) =>
  locator.evaluate((element) => {
    element.scrollIntoView({ block: "nearest" });
    const { left, top, right, bottom } = element.getBoundingClientRect();
    return left >= -0.5 && top >= -0.5 && right <= innerWidth + 0.5 && bottom <= innerHeight + 0.5;
  });
/** The text itself, not only its box, stays inside the control. */
const fits = (locator: Locator) =>
  locator.evaluate((element) => {
    const box = element.getBoundingClientRect();
    // Word by word, because a space at the end of a wrapped line may hang out of the box.
    const inBox = (() => {
      const range = document.createRange();
      const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let words = 0;
      while (texts.nextNode()) {
        for (const { index, 0: word } of texts.currentNode.textContent!.matchAll(/\S+/gu)) {
          words++;
          range.setStart(texts.currentNode, index);
          range.setEnd(texts.currentNode, index + word.length);
          if (
            [...range.getClientRects()].some(
              (rect) => rect.left < box.left - 0.5 || rect.right > box.right + 0.5,
            )
          ) {
            return false;
          }
        }
      }
      return words > 0;
    })();
    const cut = [element, ...element.querySelectorAll("*")].some(
      (part) =>
        getComputedStyle(part).textOverflow === "ellipsis" ||
        (part.clientWidth > 0 && part.scrollWidth > part.clientWidth + 1),
    );
    return inBox && !cut;
  });

for (const { name, width, height, direction } of [
  { name: "right to left", width: 320, height: 568, direction: "rtl" },
  { name: "1280x800 at 200%", width: 640, height: 400, direction: "ltr" },
  { name: "1280x1024 at 400%", width: 320, height: 256, direction: "ltr" },
  { name: "low window", width: 667, height: 320, direction: "ltr" },
] as const) {
  scenario(`every control is reachable: ${name}`, async ({ fixture, open }) => {
    const page = await open("/", { viewport: { width, height } });
    await page.evaluate((value) => (document.documentElement.dir = value), direction);
    const { dialog, field, cancel, save } = await openDialog(page, fixture.labels.en);
    const value = "Donaudampfschifffahrtsgesellschaftskapitänsmützenhalterung ".repeat(4);
    await field.fill(value);
    assert.equal(await field.inputValue(), value);
    for (const control of [cancel, save, field]) {
      assert.equal(await inWindow(control), true, String(control));
      await control.click({ trial: true }); // enabled and not covered
    }
    if (direction === "rtl") {
      const label = await dialog.getByText(fixture.labels.en.field, { exact: true }).boundingBox();
      const box = (await field.boundingBox())!;
      assert.ok(label!.x + label!.width > box.x + box.width - 2, "the label starts on the right");
    }
  });
}

for (const width of [1280, 320]) {
  scenario(`long translated labels at ${width}px`, async ({ fixture, open }) => {
    const page = await open("/?locale=long", { viewport: { width, height: 700 } });
    assert.equal(await page.locator("html").getAttribute("lang"), fixture.long);
    const labels = fixture.labels.long;
    const { dialog, field, cancel, save } = await openDialog(page, labels);
    await field.fill("");
    await save.click();
    const error = dialog.getByText(labels.required, { exact: true });
    await error.waitFor();
    for (const part of [dialog.getByText(labels.field, { exact: true }), error, cancel, save]) {
      assert.equal(await inWindow(part), true, `${String(part)} is outside the window`);
      assert.equal(await fits(part), true, `${String(part)} is cut off`);
    }
    assert.equal(
      await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth),
      true,
      "no sideways scroll",
    );
  });
}
