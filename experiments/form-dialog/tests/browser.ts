import assert from 'node:assert/strict';
import { chromium, firefox, webkit } from 'playwright';
import { guardCsp } from './csp-guard.ts';

const executablePath = process.env.BROWSER_EXECUTABLE;
const engine = { chromium, firefox, webkit }[process.env.ENGINE ?? 'chromium']!;
const browser = await engine.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
try {
  for (const spec of [
    { port: 18900, heading: 'Compact editor', dialog: 'Rename project', field: 'Project name' },
    { port: 18901, heading: 'Touch review', dialog: 'Edit record label', field: 'Record label' },
  ]) {
    const page = await browser.newPage();
    const guard = await guardCsp(page);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(`http://127.0.0.1:${spec.port}/`, { waitUntil: 'networkidle' });
    assert.equal(response?.status(), 200);
    const assertNoViolations = guard(response);
    await page.getByText(spec.heading).waitFor();
    const opener = page.getByRole('button', { name: 'Open editor' });
    await opener.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: spec.dialog });
    await dialog.waitFor();
    const field = dialog.getByRole('textbox', { name: spec.field });
    await field.fill('');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await dialog.getByText('A value is required').waitFor();
    assert.equal(await field.getAttribute('aria-invalid'), 'true');
    const describedBy = await field.getAttribute('aria-describedby');
    assert.equal(await page.locator(`[id="${describedBy}"]`).innerText(), 'A value is required');
    await page.waitForFunction(() => document.activeElement?.tagName === 'INPUT');
    assert.deepEqual(await field.evaluate(element => element.getAttributeNames().filter(name => name.startsWith('accessibility'))), []);
    // Enter that only confirms an IME candidate must not submit (229 is Safari's late keydown).
    await field.fill('composing');
    const defaultKept = await field.evaluate(element => {
      const enter = (init: KeyboardEventInit) => new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init });
      const late = enter({});
      Object.defineProperty(late, 'keyCode', { value: 229 });
      // A held key auto-repeats; only the first press may submit. It must not submit a surrounding form either.
      return [enter({ isComposing: true }), late, enter({ repeat: true })].map(event => element.dispatchEvent(event));
    });
    assert.deepEqual(defaultKept, [true, true, false]);
    assert.equal(await page.getByTestId('attempts').innerText(), '0');
    // A repeated validation failure returns focus to the field again.
    await field.fill('');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForFunction(() => document.activeElement?.tagName === 'INPUT');
    for (const button of await dialog.getByRole('button').all()) {
      const box = await button.boundingBox();
      if (spec.port === 18901 && box && (await button.innerText()).length > 0) assert.ok(box.height >= 44, `touch target ${box.height}`);
    }
    assert.equal(await page.getByTestId('attempts').innerText(), '0');
    await field.fill('pending text');
    await dialog.getByRole('button', { name: 'Switch theme' }).click();
    assert.equal(await field.inputValue(), 'pending text');
    await field.fill('reject');
    await field.press('Enter');
    await dialog.getByText('Save failed. Try again.').waitFor();
    assert.equal(await field.inputValue(), 'reject');
    await page.waitForFunction(() => document.activeElement?.tagName === 'INPUT');
    // The same failure again, started from the button, must bring focus back once more.
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('[data-testid="attempts"]')?.textContent === '2');
    await page.waitForFunction(() => document.activeElement?.tagName === 'INPUT');
    await field.fill('successful value');
    await dialog.getByRole('button', { name: 'Save', exact: true }).evaluate((element: HTMLElement) => { element.click(); element.click(); });
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await page.getByTestId('attempts').innerText(), '3');
    assert.equal(await page.getByTestId('saved-value').innerText(), 'successful value');
    await opener.click();
    await dialog.waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await opener.evaluate(element => document.activeElement === element), true);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ consumer: spec.heading, engine: process.env.ENGINE ?? 'chromium', version: browser.version(), strictCsp: 'PASS', imeGuard: 'PASS', enterSubmit: 'PASS', validation: 'PASS', themePreservesDraft: 'PASS', failedSave: 'PASS', successAndSingleFlight: 'PASS', escapeFocus: 'PASS', pageErrors: errors }));
    await assertNoViolations();
    await page.close();
  }
} finally {
  await browser.close();
}
