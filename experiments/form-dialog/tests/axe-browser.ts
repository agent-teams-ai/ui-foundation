import AxeBuilder from '@axe-core/playwright';
import { chromium, firefox, webkit, type Page } from 'playwright';
import { guardCsp } from './csp-guard.ts';
const executablePath = process.env.BROWSER_EXECUTABLE;
const engine = { chromium, firefox, webkit }[process.env.ENGINE ?? 'chromium']!;
const browser = await engine.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
async function scan(page: Page, consumer: string, phase: string) {
  const report = await new AxeBuilder({ page }).analyze();
  if (report.violations.length) process.exitCode = 1;
  console.log(JSON.stringify({ engine: process.env.ENGINE ?? 'chromium', consumer, phase, violations: report.violations.map(({ id, impact, nodes }) => ({ id, impact, nodes: nodes.map(node => ({ target: node.target, summary: node.failureSummary })) })) }));
}
try {
  for (const spec of [{ port: 18900, heading: 'Compact editor', field: 'Project name' }, { port: 18901, heading: 'Touch review', field: 'Record label' }]) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const guard = await guardCsp(page);
    const assertNoViolations = guard(await page.goto(`http://127.0.0.1:${spec.port}/`, { waitUntil: 'networkidle' }));
    await page.getByText(spec.heading).waitFor();
    await page.getByRole('button', { name: 'Open editor' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    await scan(page, spec.heading, 'initial');
    const before = await page.getByRole('main').evaluate(element => getComputedStyle(element).backgroundColor);
    await dialog.getByRole('button', { name: 'Switch theme' }).click();
    await page.waitForFunction(previous => {
      const main = document.querySelector('[role="main"]');
      return main && getComputedStyle(main).backgroundColor !== previous;
    }, before);
    await dialog.getByRole('textbox', { name: spec.field }).fill('');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await dialog.getByText('A value is required').waitFor();
    await scan(page, spec.heading, 'switched-theme-validation-error');
    await assertNoViolations();
    await context.close();
  }
} finally { await browser.close(); }
