// Pasted text and long translated labels, including on a narrow window.
import assert from 'node:assert/strict';
import type { Locator } from 'playwright';
import { consumers, launch, openDialog, openPage, report } from './support.ts';

/** The rendered text, not only its box, stays inside the control and the window. */
const fits = (locator: Locator) => locator.evaluate(element => {
  element.scrollIntoView({ block: 'nearest' });
  const box = element.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(element);
  const inWindow = (rect: DOMRect) => rect.left >= -0.5 && rect.right <= innerWidth + 0.5 && rect.top >= -0.5 && rect.bottom <= innerHeight + 0.5;
  const inBox = (rect: DOMRect) => rect.left >= box.left - 0.5 && rect.right <= box.right + 0.5;
  const notCut = [element, ...element.querySelectorAll('*')].every(part => getComputedStyle(part).textOverflow !== 'ellipsis' && (part.clientWidth === 0 || part.scrollWidth <= part.clientWidth + 1));
  return inWindow(box) && [...range.getClientRects()].every(rect => inWindow(rect) && inBox(rect)) && notCut;
});
const browser = await launch();
try {
  for (const consumer of consumers) {
    const { page, finish } = await openPage(browser, consumer.port, '/');
    const { dialog, field, save } = await openDialog(page, consumer.en);
    // A real copy and paste through the browser's own commands, into the middle of existing text.
    await field.fill('päste 日本 🙂');
    await field.press('ControlOrMeta+a');
    await field.press('ControlOrMeta+c');
    await field.fill('[]');
    await field.evaluate((element: HTMLInputElement) => element.setSelectionRange(1, 1));
    await field.press('ControlOrMeta+v');
    assert.equal(await field.inputValue(), '[päste 日本 🙂]');
    assert.equal(await page.getByTestId('attempts').innerText(), '0', 'pasting does not submit');
    await save.click();
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await page.getByTestId('saved-value').innerText(), '[päste 日本 🙂]');
    await finish();
    report({ consumer: consumer.name, paste: 'PASS' });

    for (const viewport of [{ width: 1280, height: 800 }, { width: 320, height: 568 }]) {
      const { page, finish } = await openPage(browser, consumer.port, '/?locale=long', { viewport });
      const labels = consumer.long;
      assert.notEqual(await page.locator('html').getAttribute('lang'), 'en', 'the document names the language it shows');
      const { dialog, field, cancel, save } = await openDialog(page, labels);
      await field.fill('');
      await save.click();
      const error = dialog.getByText(labels.required, { exact: true });
      await error.waitFor();
      const label = dialog.getByText(labels.field, { exact: true });
      for (const [part, locator] of Object.entries({ label, field, error, cancel, save })) assert.equal(await fits(locator), true, `${part} is cut off at ${viewport.width}px`);
      assert.equal(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth), true, 'the dialog does not scroll sideways');
      await finish();
      report({ consumer: consumer.name, longLabels: 'PASS', viewport });
    }
  }
} finally { await browser.close(); }
