// Every probe runs through this guard, so "no violations" is asserted, not assumed.
import assert from 'node:assert/strict';
import type { Page, Response } from 'playwright';

type GuardedWindow = Window & { cspViolations: string[] };

export async function guardCsp(page: Page): Promise<(response: Response | null) => () => Promise<void>> {
  await page.addInitScript(() => {
    const violations: string[] = (window as unknown as GuardedWindow).cspViolations = [];
    document.addEventListener('securitypolicyviolation', event => violations.push(event.effectiveDirective));
  });
  return response => {
    const policy = response?.headers()['content-security-policy'] ?? '';
    assert.match(policy, /style-src 'self'/, 'the probe must run under the strict header (run.sh <dir> 1)');
    assert.doesNotMatch(policy, /unsafe-inline/);
    return async () => {
      // Browsers queue the event as a task, so let pending tasks run before reading the list.
      const violations = await page.evaluate(() => new Promise<string[]>(done => setTimeout(() => done((window as unknown as GuardedWindow).cspViolations), 50)));
      assert.deepEqual(violations, [], 'strict CSP violations');
    };
  };
}
