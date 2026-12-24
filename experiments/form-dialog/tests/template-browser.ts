import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  assert.equal((await page.goto('http://127.0.0.1:18902/qualification', { waitUntil: 'networkidle' }))?.status(), 200);
  await page.getByText('Template integration fixture').waitFor();
  await page.getByRole('button', { name: 'Open editor' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit fixture' });
  const field = dialog.getByRole('textbox', { name: 'Fixture value' });
  await field.fill('');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await dialog.getByText('A value is required').waitFor();
  await field.fill('edited in independent template');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await page.getByTestId('saved-value').innerText(), 'edited in independent template');
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ independentTemplate: 'PASS', installedAdapter: 'PASS', validationAndSave: 'PASS', pageErrors: errors }));
} finally { await browser.close(); }
