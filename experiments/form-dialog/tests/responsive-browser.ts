import assert from 'node:assert/strict';
import type { Locator } from 'playwright';
import { engine, launch } from './support.ts';

const browser = await launch();
async function insideViewport(locator: Locator) {
  return locator.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height), fullyVisible: rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight };
  });
}
try {
  for (const spec of [{ port: 18900, name: 'Compact editor', field: 'Project name' }, { port: 18901, name: 'Touch review', field: 'Record label' }]) {
    for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 400 }, { width: 667, height: 320 }, { width: 1024, height: 320 }]) {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${spec.port}/`, { waitUntil: 'networkidle' });
      await page.getByText(spec.name).waitFor();
      await page.getByRole('button', { name: 'Open editor' }).click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      const field = dialog.getByRole('textbox', { name: spec.field });
      const input = 'Long synthetic label '.repeat(12);
      await field.fill(input);
      assert.equal(await field.inputValue(), input);
      await field.fill('');
      const save = dialog.getByRole('button', { name: 'Save', exact: true });
      const before = { field: await insideViewport(field), save: await insideViewport(save) };
      let actionable = true;
      try { await save.click({ timeout: 3000 }); } catch { actionable = false; }
      let errorVisible = false;
      if (actionable) errorVisible = await dialog.getByText('A value is required').isVisible();
      const error = dialog.getByText('A value is required');
      const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });
      assert.ok(actionable && errorVisible, `Save is not usable at ${viewport.width}x${viewport.height}`);
      console.log(JSON.stringify({ engine, consumer: spec.name, viewport, before, actionable, errorVisible, after: { field: await insideViewport(field), save: await insideViewport(save), cancel: await insideViewport(cancel), error: errorVisible ? await insideViewport(error) : null } }));
      await context.close();
    }
  }
} finally { await browser.close(); }
