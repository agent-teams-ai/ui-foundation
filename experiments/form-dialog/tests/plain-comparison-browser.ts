// The same form from plain Tamagui primitives and through the adapter. Prints what each one provides.
import assert from 'node:assert/strict';
import type { Locator, Page } from 'playwright';
import { consumers, launch, openPage, report } from './support.ts';

const { en: labels, port } = consumers[0];
const viewport = { width: 320, height: 160 };
async function observe(page: Page, dialog: Locator) {
  const field = dialog.getByRole('textbox');
  const save = dialog.getByRole('button', { name: labels.save, exact: true });
  const attempts = async () => Number(await page.getByTestId('attempts').innerText());
  // With the wheel, as a person would: a script can also scroll a box that hides its overflow.
  const reachable = async (locator: Locator) => {
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
    await page.mouse.wheel(0, -2000);
    for (let step = 0; step < 15; step++) {
      await page.waitForTimeout(100);
      if (await locator.evaluate(element => { const { top, bottom } = element.getBoundingClientRect(); return top >= -0.5 && bottom <= innerHeight + 0.5; })) return true;
      await page.mouse.wheel(0, 40);
    }
    return false;
  };
  const cancel = dialog.getByRole('button', { name: labels.cancel, exact: true });
  const reached: boolean[] = [];
  for (const control of [dialog.getByRole('heading'), field, cancel, save]) reached.push(await reachable(control));
  const result: Record<string, boolean> = {
    fieldHasAccessibleName: await dialog.getByRole('textbox', { name: labels.field, exact: true }).count() === 1,
    lowWindowReachesEveryAction: reached.every(Boolean),
    panelUsesProductColor: await dialog.evaluate(element => getComputedStyle(element).backgroundColor) === 'rgb(24, 40, 58)',
  };
  await field.fill('');
  await save.evaluate((element: HTMLElement) => element.click());
  const error = dialog.getByText(labels.required);
  await error.waitFor();
  result.errorIsLinkedToField = await field.getAttribute('aria-invalid') === 'true' && (await field.getAttribute('aria-describedby')) === await error.getAttribute('id');
  await field.fill('composing');
  await field.evaluate(element => {
    const late = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    Object.defineProperty(late, 'keyCode', { value: 229 });
    element.dispatchEvent(late);
  });
  await page.waitForTimeout(100);
  result.imeConfirmationDoesNotSubmit = await attempts() === 0;
  // Behavior the primitive already provides, so the adapter adds nothing here.
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  result.escapeClosesAndRestoresFocus = await page.waitForFunction(name => document.activeElement?.textContent === name, labels.open, { timeout: 2000 }).then(() => true, () => false);
  return result;
}
const browser = await launch();
try {
  const results: Record<string, boolean>[] = [];
  for (const path of ['/plain.html', '/']) {
    const { page, finish } = await openPage(browser, port, path, { viewport });
    await page.getByRole('button', { name: labels.open }).click();
    const dialog = page.getByRole('dialog', { name: labels.title });
    await dialog.waitFor();
    results.push(await observe(page, dialog));
    await finish();
  }
  const [plain, adapter] = results as [Record<string, boolean>, Record<string, boolean>];
  report({ plain, adapter });
  assert.ok(Object.values(adapter).every(Boolean), 'the adapter provides every listed behavior');
} finally { await browser.close(); }
