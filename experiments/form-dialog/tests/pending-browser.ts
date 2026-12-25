// While a save is pending: the button keeps its name, progress is announced, and no close request takes effect.
import assert from 'node:assert/strict';
import { consumers, launch, openDialog, openPage, report } from './support.ts';

const browser = await launch();
try {
  for (const consumer of consumers) {
    for (const outcome of ['saved', 'reject'] as const) {
      const { page, finish } = await openPage(browser, consumer.port, '/?saveDelay=1500');
      const labels = consumer.en;
      const { dialog, field, cancel, save } = await openDialog(page, labels);
      await field.fill(outcome);
      await field.press('Enter');
      const status = dialog.getByRole('status');
      await status.getByText(labels.saving).waitFor();
      assert.equal(await save.count(), 1, 'the pending button is still found by its name');
      assert.equal(await save.getAttribute('aria-busy'), 'true');
      assert.equal(await save.isDisabled(), true);
      assert.equal(await cancel.isDisabled(), true);
      await page.keyboard.press('Escape');
      await page.mouse.click(4, 4); // the backdrop
      await cancel.evaluate((element: HTMLElement) => element.click());
      // Every control that had focus is disabled now; the keyboard must still not reach the page underneath.
      for (const key of ['Tab', 'Tab', 'Shift+Tab', 'Enter', 'Escape']) {
        await page.keyboard.press(key);
        assert.equal(await page.evaluate(() => {
          const active = document.activeElement;
          return active === null || active === document.body || active.closest('[role="dialog"]') !== null;
        }), true, `${key} moved focus behind the dialog`);
      }
      assert.equal(await dialog.count(), 1, 'the dialog stays until the save settles');
      assert.equal(await status.innerText(), labels.saving, 'the save was still pending during the whole sequence');
      assert.equal(await page.getByTestId('attempts').innerText(), '1');
      if (outcome === 'saved') {
        await dialog.waitFor({ state: 'hidden' });
        assert.equal(await page.getByTestId('saved-value').innerText(), 'saved');
        await page.waitForFunction(name => document.activeElement?.textContent === name, labels.open);
      } else {
        await dialog.getByText('Save failed. Try again.').waitFor();
        assert.equal(await field.inputValue(), 'reject');
        assert.equal(await status.innerText(), '');
        // The ignored requests are not queued: closing needs a new one, and then it works.
        assert.equal(await dialog.count(), 1);
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'hidden' });
        assert.equal(await page.getByTestId('saved-value').innerText(), 'Initial value');
      }
      await finish();
      report({ consumer: consumer.name, outcome, accessibleName: 'PASS', progressAnnounced: 'PASS', closeIgnoredWhilePending: 'PASS', singleOperation: 'PASS' });
    }
  }
} finally { await browser.close(); }
