import assert from 'node:assert/strict';
import { chromium, firefox, webkit, type Locator } from 'playwright';
import { guardCsp } from './csp-guard.ts';
const executablePath = process.env.BROWSER_EXECUTABLE;
const engine = { chromium, firefox, webkit }[process.env.ENGINE ?? 'chromium']!;
const browser = await engine.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
const color = (locator: Locator, property: 'color' | 'backgroundColor') => locator.evaluate((element, property) => getComputedStyle(element)[property], property);
try {
  for (const spec of [
    { port: 18900, heading: 'Compact editor', dialog: 'Rename project', field: 'Project name', surface: 'rgb(16, 27, 41)', panel: 'rgb(24, 40, 58)', next: 'rgb(244, 248, 252)', nextPanel: 'rgb(255, 255, 255)' },
    { port: 18901, heading: 'Touch review', dialog: 'Edit record label', field: 'Record label', surface: 'rgb(241, 248, 242)', panel: 'rgb(255, 255, 255)', next: 'rgb(16, 36, 26)', nextPanel: 'rgb(24, 52, 38)' },
  ]) {
    const page = await browser.newPage();
    const guard = await guardCsp(page);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(`http://127.0.0.1:${spec.port}/`, { waitUntil: 'networkidle' });
    assert.equal(response?.status(), 200);
    const assertNoViolations = guard(response);
    await page.getByText(spec.heading).waitFor();
    const main = page.getByRole('main');
    assert.equal(await color(main, 'backgroundColor'), spec.surface);
    await page.getByRole('button', { name: 'Open editor' }).click();
    const dialog = page.getByRole('dialog', { name: spec.dialog });
    await dialog.waitFor();
    const field = dialog.getByRole('textbox', { name: spec.field });
    assert.equal(await color(dialog, 'backgroundColor'), spec.panel);
    assert.equal(await color(field, 'backgroundColor'), spec.surface);
    await field.fill('independent draft');
    await field.focus();
    await dialog.getByRole('button', { name: 'Switch theme' }).evaluate((element: HTMLElement) => element.click());
    await page.waitForFunction(([selector, expected]) => {
      const element = document.querySelector(selector);
      return element && getComputedStyle(element).backgroundColor === expected;
    }, ['[role="main"]', spec.next]);
    assert.equal(await color(dialog, 'backgroundColor'), spec.nextPanel);
    assert.equal(await color(field, 'backgroundColor'), spec.next);
    assert.equal(await field.inputValue(), 'independent draft');
    assert.equal(await field.evaluate(element => document.activeElement === element), true);
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ consumer: spec.heading, surface: spec.surface, afterTheme: spec.next, panel: spec.panel, afterPanel: spec.nextPanel, draftAndFocus: 'PASS', pageErrors: errors }));
    await assertNoViolations();
    await page.close();
  }
} finally { await browser.close(); }
