import assert from 'node:assert/strict';
import { chromium, firefox, webkit, type Locator, type Page } from 'playwright';
import { guardCsp } from './csp-guard.ts';

const port = Number(process.env.SPIKE_PORT ?? 18900);
const executablePath = process.env.BROWSER_EXECUTABLE;
const engine = { chromium, firefox, webkit }[process.env.ENGINE ?? 'chromium']!;
const browser = await engine.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
const color = (locator: Locator, property: 'color' | 'backgroundColor') =>
  locator.evaluate((element, property) => getComputedStyle(element)[property], property);
async function focusedInside(page: Page, dialog: Locator) {
  return dialog.evaluate(element => element.contains(document.activeElement));
}
try {
  const page = await browser.newPage();
  const guard = await guardCsp(page);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const response = await page.goto(`http://127.0.0.1:${port}/dual-root.html`, { waitUntil: 'networkidle' });
    assert.equal(response?.status(), 200);
    const assertNoViolations = guard(response);
  const rootA = page.locator('#root-a');
  const rootB = page.locator('#root-b');
  await rootA.getByText('Compact A').waitFor();
  await rootB.getByText('Compact B').waitFor();
  const surfaceA = rootA.locator('[role="main"]');
  const surfaceB = rootB.locator('[role="region"]');
  console.log(JSON.stringify({ phase: 'environment', hasFocus: await page.evaluate(() => document.hasFocus()), engine: await browser.version() }));
  const aBefore = await color(surfaceA, 'backgroundColor');
  const bBefore = await color(surfaceB, 'backgroundColor');
  assert.notEqual(aBefore, bBefore, 'separate roots must initially render their requested light/dark themes');
  const openerA = rootA.getByRole('button', { name: 'Open editor' });
  await openerA.click();
  const dialog = page.getByRole('dialog', { name: 'Rename project' });
  await dialog.waitFor();
  assert.equal(await focusedInside(page, dialog), true, 'opening must focus the dialog without the test forcing focus');
  for (const key of ['Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
    await page.keyboard.press(key);
    assert.equal(await focusedInside(page, dialog), true, `${key} must keep focus in the modal`);
  }
  const field = dialog.getByRole('textbox', { name: 'Project name' });
  await field.fill('draft survives theme');
  await field.focus();
  await field.evaluate((element: HTMLInputElement) => element.setSelectionRange(3, 8));
  const probe = dialog.getByTestId('portal-theme-probe');
  const portalBefore = { content: await color(dialog, 'backgroundColor'), field: await color(field, 'backgroundColor'), text: await color(field, 'color'), probe: await color(probe, 'backgroundColor'), probeText: await color(probe, 'color') };
  await dialog.getByRole('button', { name: 'Switch theme' }).evaluate((element: HTMLElement) => element.click());
  await page.waitForFunction(([selector, previous]) => {
    const element = document.querySelector(selector);
    return element && getComputedStyle(element).backgroundColor !== previous;
  }, ['#root-a [role="main"]', aBefore]);
  assert.equal(await field.inputValue(), 'draft survives theme');
  assert.equal(await field.evaluate(element => document.activeElement === element), true, 'theme update should retain active input');
  assert.deepEqual(await field.evaluate((element: HTMLInputElement) => [element.selectionStart, element.selectionEnd]), [3, 8]);
  assert.equal(await color(surfaceB, 'backgroundColor'), bBefore, 'other root must retain its theme');
  const portalAfter = { content: await color(dialog, 'backgroundColor'), field: await color(field, 'backgroundColor'), text: await color(field, 'color'), probe: await color(probe, 'backgroundColor'), probeText: await color(probe, 'color') };
  console.log(JSON.stringify({ phase: 'theme-and-focus', rootABefore: aBefore, rootAAfter: await color(surfaceA, 'backgroundColor'), rootB: bBefore, portalBefore, portalAfter }));
  assert.equal(portalBefore.probe, aBefore, 'custom theme roles should reach the portal');
  assert.equal(portalAfter.probe, await color(surfaceA, 'backgroundColor'), 'portal theme roles should follow the owning root');
  assert.equal(portalBefore.content, 'rgb(24, 40, 58)', 'dialog panel should use the owner dark theme');
  assert.equal(portalAfter.content, 'rgb(255, 255, 255)', 'dialog panel should follow the owner light theme');
  assert.equal(portalBefore.field, aBefore, 'field surface should use the owner theme');
  assert.equal(portalAfter.field, await color(surfaceA, 'backgroundColor'), 'field surface should follow the owner theme');
  assert.equal(portalBefore.text, portalBefore.probeText, 'field text should use the owner dark theme');
  assert.equal(portalAfter.text, portalAfter.probeText, 'field text should follow the owner light theme');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await openerA.evaluate(element => document.activeElement === element), true);
  await openerA.click();
  await dialog.waitFor();
  await dialog.getByRole('textbox', { name: 'Project name' }).fill('old pending operation');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await page.locator('#remove-a').evaluate((element: HTMLElement) => element.click());
  await dialog.waitFor({ state: 'hidden' });
  await page.locator('#mount-a').click();
  await rootA.getByText('Compact A').waitFor();
  await page.waitForTimeout(500); // The synthetic save settles after 250 ms; the new mount must stay usable and untouched.
  assert.equal(await rootA.getByTestId('saved-value').innerText(), 'Initial value');
  await rootB.getByRole('button', { name: 'Open editor' }).click();
  await dialog.waitFor();
  await page.locator('#remove-b').evaluate((element: HTMLElement) => element.click());
  await dialog.waitFor({ state: 'hidden' });
  await rootA.getByRole('button', { name: 'Open editor' }).click();
  await dialog.waitFor();
  // The reverse order: B is present while A goes away with its dialog open, and B still works.
  await page.locator('#mount-b').evaluate((element: HTMLElement) => element.click());
  await rootB.getByText('Compact B').waitFor();
  await page.locator('#remove-a').evaluate((element: HTMLElement) => element.click());
  await dialog.waitFor({ state: 'hidden' });
  await rootB.getByRole('button', { name: 'Open editor' }).click();
  await dialog.waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ phase: 'lifecycle', tabTrap: 'PASS', focusAndSelectionOnThemeChange: 'PASS', independentTheme: 'PASS', remountDuringPendingSave: 'PASS', unmountBothOrders: 'PASS', pageErrors: errors }));
  await assertNoViolations();
  await page.close();
} finally { await browser.close(); }
