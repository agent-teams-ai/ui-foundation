// Right-to-left, 200% zoom equivalent and long translated values must keep every action reachable.
import assert from 'node:assert/strict';
import { chromium, firefox, webkit, type Locator } from 'playwright';
import { guardCsp } from './csp-guard.ts';

const executablePath = process.env.BROWSER_EXECUTABLE;
const engine = { chromium, firefox, webkit }[process.env.ENGINE ?? 'chromium']!;
const browser = await engine.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
const inside = (locator: Locator) => locator.evaluate(element => {
  const rect = element.getBoundingClientRect();
  return rect.left >= -0.5 && rect.top >= -0.5 && rect.right <= innerWidth + 0.5 && rect.bottom <= innerHeight + 0.5;
});
const long = 'Donaudampfschifffahrtsgesellschaftskapitänsmützenhalterung ';
try {
  for (const port of [18900, 18901]) {
    for (const profile of [
      { name: 'rtl-320', direction: 'rtl', viewport: { width: 320, height: 568 } },
      { name: 'zoom-200-of-1280x800', direction: 'ltr', viewport: { width: 640, height: 400 } },
      { name: 'zoom-400-reflow', direction: 'ltr', viewport: { width: 320, height: 256 } },
    ]) {
      const context = await browser.newContext({ viewport: profile.viewport });
      const page = await context.newPage();
      const guard = await guardCsp(page);
      const assertNoViolations = guard(await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' }));
      await page.evaluate(direction => { document.documentElement.dir = direction; }, profile.direction);
      await page.getByRole('button', { name: 'Open editor' }).click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      const field = dialog.getByRole('textbox');
      await field.fill(long.repeat(4));
      assert.equal(await field.inputValue(), long.repeat(4));
      const reachable: Record<string, boolean> = {};
      for (const name of ['Cancel', 'Save']) {
        const button = dialog.getByRole('button', { name, exact: true });
        await button.evaluate(element => element.scrollIntoView({ block: 'nearest' }));
        reachable[name] = await inside(button);
        await button.click({ trial: true }); // enabled and not covered
      }
      await field.evaluate(element => element.scrollIntoView({ block: 'nearest' }));
      reachable.field = await inside(field);
      await field.click({ trial: true });
      const ok = Object.values(reachable).every(Boolean);
      if (!ok) process.exitCode = 1;
      console.log(JSON.stringify({ engine: process.env.ENGINE ?? 'chromium', port, profile: profile.name, reachable, result: ok ? 'PASS' : 'FAIL' }));
      await assertNoViolations();
      await context.close();
    }
  }
} finally { await browser.close(); }
