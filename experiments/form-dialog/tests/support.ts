import { chromium, firefox, webkit, type Browser, type BrowserContextOptions, type Page } from 'playwright';
import { guardCsp } from './csp-guard.ts';

export const engine = process.env.ENGINE ?? 'chromium';
export function launch(): Promise<Browser> {
  const executablePath = process.env.BROWSER_EXECUTABLE;
  return { chromium, firefox, webkit }[engine]!.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
}

export const consumers = [
  {
    name: 'Compact editor', port: 18900,
    en: { open: 'Open editor', title: 'Rename project', field: 'Project name', cancel: 'Cancel', save: 'Save', saving: 'Saving…', required: 'A value is required' },
    long: { open: 'Projektnamen bearbeiten', title: 'Projektbezeichnung ändern', field: 'Vollständige Projektbezeichnung einschließlich Versionskennzeichnung', cancel: 'Bearbeitung abbrechen', save: 'Projektbezeichnung dauerhaft speichern', saving: 'Projektbezeichnung wird gespeichert…', required: 'Eine nicht leere Projektbezeichnung ist erforderlich' },
  },
  {
    name: 'Touch review', port: 18901,
    en: { open: 'Open editor', title: 'Edit record label', field: 'Record label', cancel: 'Cancel', save: 'Save', saving: 'Saving…', required: 'A value is required' },
    long: { open: "Modifier l'enregistrement", title: "Modification du libellé de l'enregistrement", field: "Libellé complet de l'enregistrement, numéro de version compris", cancel: 'Abandonner les modifications', save: 'Enregistrer définitivement le libellé', saving: 'Enregistrement du libellé en cours…', required: 'Un libellé non vide est obligatoire' },
  },
] as const;
export type Consumer = (typeof consumers)[number];
export type Labels = Consumer['en' | 'long'];

/** Opens a page under the strict header; `finish` asserts that nothing failed and closes it. */
export async function openPage(browser: Browser, port: number, path: string, options: BrowserContextOptions = {}) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const guard = await guardCsp(page);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const assertNoViolations = guard(await page.goto(`http://127.0.0.1:${port}${path}`, { waitUntil: 'networkidle' }));
  return {
    page,
    finish: async () => {
      await assertNoViolations();
      await context.close();
      if (errors.length > 0) throw new Error(`page errors: ${errors.join('; ')}`);
    },
  };
}
export async function openDialog(page: Page, labels: Labels) {
  await page.getByRole('button', { name: labels.open, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: labels.title, exact: true });
  await dialog.waitFor();
  return {
    dialog,
    field: dialog.getByRole('textbox', { name: labels.field, exact: true }),
    cancel: dialog.getByRole('button', { name: labels.cancel, exact: true }),
    save: dialog.getByRole('button', { name: labels.save, exact: true }),
  };
}
export function report(result: Record<string, unknown>): void {
  console.log(JSON.stringify({ engine, ...result }));
}
