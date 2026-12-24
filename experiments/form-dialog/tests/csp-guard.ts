// Every probe runs through this guard, so "no violations" is asserted, not assumed.
import assert from 'node:assert/strict';
import type { Page, Response } from 'playwright';

export async function guardCsp(page: Page): Promise<(response: Response | null) => () => void> {
  const violations: string[] = [];
  await page.exposeFunction('recordCsp', (value: string) => violations.push(value));
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', event => {
    void (window as unknown as { recordCsp: (value: string) => Promise<void> }).recordCsp(event.effectiveDirective);
  }));
  return response => {
    const policy = response?.headers()['content-security-policy'] ?? '';
    assert.match(policy, /style-src 'self'/, 'the probe must run under the strict header (run.sh <dir> 1)');
    assert.doesNotMatch(policy, /unsafe-inline/);
    return () => assert.deepEqual(violations, [], 'strict CSP violations');
  };
}
