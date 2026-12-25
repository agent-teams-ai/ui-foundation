// Usage: ELECTRON=<binary> SPIKE_ROOT=<compact/dist> node electron-probe.ts
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { _electron } from 'playwright';

const app = await _electron.launch({ executablePath: process.env.ELECTRON!, args: [fileURLToPath(new URL('./electron-main.cjs', import.meta.url))], env: { ...process.env } as Record<string, string> });
try {
  const page = await app.firstWindow();
  const problems: string[] = [];
  page.on('pageerror', error => problems.push(error.message));
  page.on('console', message => { if (message.type() === 'error') problems.push(message.text()); });
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', event => console.error(`CSP ${event.effectiveDirective}`)));
  const response = await page.reload({ waitUntil: 'networkidle' });
  assert.match((await response!.allHeaders())['content-security-policy'] ?? '', /style-src 'self'/);
  const opener = page.getByRole('button', { name: 'Open editor' });
  await opener.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Rename project' });
  const field = dialog.getByRole('textbox', { name: 'Project name' });
  await field.fill('');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await dialog.getByText('A value is required').waitFor();
  await field.fill('pending text');
  await dialog.getByRole('button', { name: 'Switch theme' }).click();
  assert.equal(await field.inputValue(), 'pending text');
  await field.fill('reject');
  await field.press('Enter');
  await dialog.getByText('Save failed. Try again.').waitFor();
  await page.waitForFunction(() => document.activeElement?.tagName === 'INPUT');
  await field.fill('desktop value');
  await field.press('Enter');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await page.getByTestId('saved-value').innerText(), 'desktop value');
  await opener.click();
  await dialog.waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await opener.evaluate(element => document.activeElement === element), true);
  assert.deepEqual(problems, []);
  console.log(JSON.stringify({ host: 'electron', version: await app.evaluate(() => process.versions.electron), platform: process.platform, strictCsp: 'PASS', dialogFlow: 'PASS' }));
} finally {
  await app.close();
}
