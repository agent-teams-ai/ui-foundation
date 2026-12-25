// Pasted text and long translated labels, including on a narrow window.
import assert from 'node:assert/strict';
import type { Locator } from 'playwright';
import { consumers, launch, openDialog, openPage, report } from './support.ts';

/** Text is neither cut by its own box nor outside the window. */
const fits = (locator: Locator) => locator.evaluate(element => {
  element.scrollIntoView({ block: 'nearest' });
  const rect = element.getBoundingClientRect();
  const boxes = [element, ...element.querySelectorAll('*')];
  return rect.left >= -0.5 && rect.right <= innerWidth + 0.5 && rect.top >= -0.5 && rect.bottom <= innerHeight + 0.5
    && boxes.every(box => {
      const { textOverflow, overflowX } = getComputedStyle(box);
      return textOverflow !== 'ellipsis' && (overflowX === 'visible' || box.scrollWidth <= box.clientWidth + 1)
        && box.getBoundingClientRect().right <= rect.right + 0.5;
    });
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
