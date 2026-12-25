// Repeated open/close: focus stays trapped, returns to the opener, and nothing is left behind.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';
import { guardCsp } from './csp-guard.ts';

const executablePath = process.env.BROWSER_EXECUTABLE;
const engine = { chromium, firefox, webkit }[process.env.ENGINE ?? 'chromium']!;
const browser = await engine.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
try {
  for (const port of [18900, 18901]) {
    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      const context = await browser.newContext({ reducedMotion });
      const page = await context.newPage();
      const guard = await guardCsp(page);
      const assertNoViolations = guard(await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' }));
      const opener = page.getByRole('button', { name: 'Open editor' });
      const openerElement = await opener.elementHandle();
      const dialog = page.getByRole('dialog');
      for (let cycle = 0; cycle < 20; cycle++) {
        await opener.focus();
        await page.keyboard.press('Enter');
        await dialog.waitFor();
        await page.waitForFunction(() => document.querySelector('[role=dialog]')?.contains(document.activeElement));
        for (let step = 0; step < 12; step++) {
          await page.keyboard.press(step < 8 ? 'Tab' : 'Shift+Tab');
          assert.equal(await dialog.evaluate(element => element.contains(document.activeElement)), true, `focus escaped: cycle ${cycle} step ${step}`);
        }
        if (cycle % 2 === 0) await page.keyboard.press('Escape');
        else await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
        await dialog.waitFor({ state: 'hidden' });
        await page.waitForFunction(element => document.activeElement === element, openerElement);
      }
      assert.equal(await page.locator('[role="dialog"]').count(), 0);
      assert.notEqual(await page.evaluate(() => getComputedStyle(document.body).pointerEvents), 'none');
      console.log(JSON.stringify({ engine: process.env.ENGINE ?? 'chromium', port, reducedMotion, cycles: 20, result: 'PASS' }));
      await assertNoViolations();
      await context.close();
    }
  }
} finally { await browser.close(); }
