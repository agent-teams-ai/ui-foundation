// Focus, hover, pressed and disabled as rendered, in both themes, and the visual differences between the two products.
// SHOTS=<directory> also saves one image per state; use Chromium, elsewhere the capture itself adds inline styles.
import assert from 'node:assert/strict';
import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from 'playwright';
import { consumers, engine, launch, openDialog, openPage, report } from './support.ts';

const NON_TEXT_RATIO = 3; // WCAG 2 1.4.11, for the focus indicator
function luminance(color: string): number {
  const channels = color.match(/[\d.]+/g)!.slice(0, 3).map(Number).map(value => value / 255).map(value => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}
function ratio(a: string, b: string): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number];
  return (high + 0.05) / (low + 0.05);
}
const look = (locator: Locator) => locator.evaluate(element => {
  const { backgroundColor, outlineColor, outlineStyle, outlineWidth, opacity, borderRadius } = getComputedStyle(element);
  const outline = outlineStyle === 'none' ? 0 : Number.parseFloat(outlineWidth);
  // A computed outline can still be cut by an ancestor that scrolls.
  const rect = element.getBoundingClientRect();
  let clipped = false;
  for (let box = element.parentElement; box && box !== document.body; box = box.parentElement) {
    if (getComputedStyle(box).overflowX === 'visible') continue;
    const area = box.getBoundingClientRect();
    clipped ||= rect.left - outline < area.left || rect.right + outline > area.right || rect.top - outline < area.top || rect.bottom + outline > area.bottom;
  }
  return { backgroundColor, outlineColor, outline, clipped, opacity: Number(opacity), borderRadius };
});
async function assertReadable(page: Page, state: string) {
  const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').withRules(['color-contrast']).analyze();
  assert.deepEqual(violations.flatMap(({ nodes }) => nodes.map(node => node.failureSummary)), [], state);
}

const browser = await launch();
const styles: Record<string, unknown>[] = [];
try {
  for (const consumer of consumers) {
    const { page, finish } = await openPage(browser, consumer.port, '/?saveDelay=6000');
    const { dialog, field, cancel, save } = await openDialog(page, consumer.en);
    for (const theme of ['initial', 'switched'] as const) {
      const capture = async (state: string) => {
        if (process.env.SHOTS) await dialog.screenshot({ path: `${process.env.SHOTS}/${consumer.port}-${theme}-${state}.png`, animations: 'disabled' });
      };
      await field.fill('value');
      const panel = (await look(dialog)).backgroundColor;
      const rest = await look(cancel);
      // The indicator belongs to keyboard focus, so controls are reached with Tab.
      await field.focus();
      const focusRing: Record<string, number> = {};
      for (const [name, control] of Object.entries({ field, cancel, save })) {
        for (let step = 0; step < 6 && !(await control.evaluate(element => element === document.activeElement)); step++) await page.keyboard.press('Tab');
        assert.equal(await control.evaluate(element => element === document.activeElement), true, `${name} is reachable with Tab`);
        const focused = await look(control);
        assert.ok(focused.outline >= 2, `${name} shows a focus outline`);
        assert.equal(focused.clipped, false, `${consumer.name}: ${name} focus outline is cut off`);
        const contrast = ratio(focused.outlineColor, panel);
        assert.ok(contrast >= NON_TEXT_RATIO, `${name} focus outline ${contrast}`);
        focusRing[name] = Number(contrast.toFixed(2));
      }
      await assertReadable(page, 'focus');
      await capture('focus');
      await field.focus();
      await cancel.hover();
      const hover = await look(cancel);
      assert.notEqual(hover.backgroundColor, rest.backgroundColor, 'hover is visible');
      await assertReadable(page, 'hover');
      await capture('hover');
      await page.mouse.down();
      const pressed = await look(cancel);
      assert.ok(pressed.opacity < 1 && pressed.backgroundColor !== hover.backgroundColor, 'pressed differs from hover');
      await assertReadable(page, 'pressed');
      await capture('pressed');
      await page.mouse.move(1, 1); // released elsewhere, so nothing is activated
      await page.mouse.up();
      assert.equal(await dialog.count(), 1);
      await field.fill('reject');
      await save.click();
      await page.waitForFunction(() => document.querySelector('[role="dialog"] [aria-busy="true"]') !== null);
      const disabled = await look(cancel);
      assert.ok(disabled.opacity <= 0.5, 'disabled is dimmed');
      // axe skips disabled controls, which WCAG exempts; this covers the rest of the dialog, such as the status text.
      await assertReadable(page, 'disabled');
      await capture('disabled');
      await dialog.getByText('Save failed. Try again.').waitFor();
      report({ consumer: consumer.name, theme, focusRing, hover: 'PASS', pressed: 'PASS', disabled: 'PASS', textContrast: 'PASS' });
      if (theme === 'initial') {
        const [a, b] = [await cancel.boundingBox(), await save.boundingBox()];
        styles.push({ controlRadius: rest.borderRadius, panelRadius: (await look(dialog)).borderRadius, saveIcon: (await save.innerText()).includes('✓'), actions: Math.abs(a!.y - b!.y) < 1 ? 'row' : 'column' });
        await dialog.getByRole('button', { name: 'Switch theme' }).click();
        await page.waitForFunction(previous => getComputedStyle(document.querySelector('[role="dialog"]')!).backgroundColor !== previous, panel);
      }
    }
    await finish();
  }
  assert.deepEqual(styles, [
    { controlRadius: '2px', panelRadius: '3px', saveIcon: true, actions: 'row' },
    { controlRadius: '6px', panelRadius: '9px', saveIcon: false, actions: 'column' },
  ]);
  console.log(JSON.stringify({ engine, sameArchiveDifferentStyle: styles }));
} finally { await browser.close(); }
