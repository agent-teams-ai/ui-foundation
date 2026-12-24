import { chromium } from 'playwright';

const executablePath = process.env.BROWSER_EXECUTABLE;
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
try {
  for (const spec of [{ port: 18900, heading: 'Compact editor' }, { port: 18901, heading: 'Touch review' }]) {
    const page = await browser.newPage();
    const violations: string[] = [];
    const errors: string[] = [];
    await page.exposeFunction('recordCsp', (directive: string) => violations.push(directive));
    await page.addInitScript(() => document.addEventListener('securitypolicyviolation', event => {
      void (window as unknown as { recordCsp: (directive: string) => Promise<void> }).recordCsp(event.effectiveDirective);
    }));
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(`http://127.0.0.1:${spec.port}/`, { waitUntil: 'networkidle' });
    let dialogOpened = false;
    try {
      await page.getByText(spec.heading).waitFor({ timeout: 5000 });
      await page.getByRole('button', { name: 'Open editor' }).click({ timeout: 5000 });
      await page.getByRole('dialog').waitFor({ timeout: 5000 });
      dialogOpened = true;
    } catch { /* Rendering failure remains part of the result. */ }
    console.log(JSON.stringify({ consumer: spec.heading, status: response?.status(), cspHeader: response?.headers()['content-security-policy'], dialogOpened, violations: violations.reduce<Record<string, number>>((counts, key) => ({ ...counts, [key]: (counts[key] ?? 0) + 1 }), {}), pageErrors: errors }));
    await page.close();
  }
} finally { await browser.close(); }
