// The built fixtures served from loopback under a strict content policy, and one test per engine and fixture.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { after, before, test } from "node:test";
import {
  chromium,
  firefox,
  webkit,
  type Browser,
  type BrowserContextOptions,
  type Locator,
  type Page,
} from "playwright";

const types = { chromium, firefox, webkit };
type Engine = keyof typeof types;
const engines = (process.env["ENGINES"] ?? "chromium,firefox,webkit").split(",") as Engine[];

export const fixtures = {
  compact: {
    heading: "Compact editor",
    long: "de",
    colors: {
      surface: "rgb(16, 27, 41)",
      panel: "rgb(24, 40, 58)",
      nextSurface: "rgb(244, 248, 252)",
      nextPanel: "rgb(255, 255, 255)",
    },
    labels: {
      en: {
        open: "Open editor",
        title: "Rename project",
        field: "Project name",
        cancel: "Cancel",
        save: "Save",
      },
      long: {
        open: "Projektnamen bearbeiten",
        title: "Projektbezeichnung ändern",
        field: "Vollständige Projektbezeichnung einschließlich Versionskennzeichnung",
        cancel: "Bearbeitung abbrechen",
        save: "Projektbezeichnung dauerhaft speichern",
        required: "Eine nicht leere Projektbezeichnung ist erforderlich",
      },
    },
  },
  touch: {
    heading: "Touch review",
    long: "fr",
    colors: {
      surface: "rgb(241, 248, 242)",
      panel: "rgb(255, 255, 255)",
      nextSurface: "rgb(16, 36, 26)",
      nextPanel: "rgb(24, 52, 38)",
    },
    labels: {
      en: {
        open: "Open editor",
        title: "Edit record label",
        field: "Record label",
        cancel: "Cancel",
        save: "Save",
      },
      long: {
        open: "Modifier l'enregistrement",
        title: "Modification du libellé de l'enregistrement",
        field: "Libellé complet de l'enregistrement, numéro de version compris",
        cancel: "Abandonner les modifications",
        save: "Enregistrer définitivement le libellé",
        required: "Un libellé non vide est obligatoire",
      },
    },
  },
} as const;
export type FixtureName = keyof typeof fixtures;
export const SAVING = "Saving…";

// The only allowance beyond 'self' is the hash of an empty style element, which Tamagui fills through CSSOM.
export const policy =
  "default-src 'self'; script-src 'self'; style-src 'self' 'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";
const contentTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
};

function serve(root: string) {
  const respond = async (request: IncomingMessage, response: ServerResponse) => {
    const { pathname } = new URL(request.url!, "http://local");
    const file = path.join(root, pathname === "/" ? "index.html" : path.normalize(pathname));
    response.setHeader("Content-Security-Policy", policy);
    try {
      const body = await readFile(file);
      response
        .writeHead(200, {
          "Content-Type": contentTypes[path.extname(file)] ?? "application/octet-stream",
        })
        .end(body);
    } catch {
      response.writeHead(404).end();
    }
  };
  const server = createServer((request, response) => {
    void respond(request, response);
  });
  return new Promise<{ origin: string; close: () => void }>((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve({
        origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
        close: () => server.close(),
      });
    });
  });
}

/** Another version of the page. Its policy violations and errors are expected, and collected here. */
export interface ChangedPage {
  readonly html?: (html: string) => string;
  readonly policy?: string;
  readonly errors: string[];
}

export interface Scenario {
  readonly name: FixtureName;
  readonly engine: Engine;
  readonly fixture: (typeof fixtures)[FixtureName];
  /** Opens a page. At the end of the test it must have no errors and no policy violations. */
  readonly open: (
    url: string,
    options?: BrowserContextOptions,
    changed?: ChangedPage,
  ) => Promise<Page>;
}

const servers = new Map<FixtureName, Awaited<ReturnType<typeof serve>>>();
const browsers = new Map<Engine, Browser>();
before(async () => {
  for (const name of Object.keys(fixtures) as FixtureName[]) {
    servers.set(
      name,
      await serve(path.resolve(import.meta.dirname, "../../../../fixtures", name, "dist")),
    );
  }
});
after(async () => {
  for (const browser of browsers.values()) {
    await browser.close();
  }
  for (const server of servers.values()) {
    server.close();
  }
});

type GuardedWindow = Window & { violations: string[] };

export function scenario(
  title: string,
  run: (scenario: Scenario) => Promise<void>,
  only?: FixtureName,
): void {
  for (const engine of engines) {
    for (const name of only ? [only] : (Object.keys(fixtures) as FixtureName[])) {
      void test(`${title} [${name}, ${engine}]`, { timeout: 180_000 }, async () => {
        let browser = browsers.get(engine);
        if (!browser) {
          browsers.set(engine, (browser = await types[engine].launch()));
        }
        const pages: Page[] = [];
        const expected = new Set<Page>();
        const errors: string[] = [];
        const open: Scenario["open"] = async (url, options = {}, changed) => {
          const page = await (await browser.newContext(options)).newPage();
          pages.push(page);
          page.on("pageerror", (error) => (changed?.errors ?? errors).push(error.message));
          await page.addInitScript(() => {
            const violations: string[] = ((window as unknown as GuardedWindow).violations = []);
            document.addEventListener("securitypolicyviolation", (event) =>
              violations.push(event.effectiveDirective),
            );
          });
          if (changed) {
            expected.add(page);
            await page.route("**/", async (route) => {
              const original = await route.fetch();
              const body = await original.text();
              const headers = {
                ...original.headers(),
                "content-security-policy": changed.policy ?? policy,
              };
              await route.fulfill({
                response: original,
                headers,
                body: changed.html?.(body) ?? body,
              });
            });
          }
          const response = await page.goto(servers.get(name)!.origin + url, {
            waitUntil: "networkidle",
          });
          assert.equal(
            response?.headers()["content-security-policy"],
            changed?.policy ?? policy,
            "the page has the strict policy",
          );
          return page;
        };
        try {
          await run({ name, engine, fixture: fixtures[name], open });
          for (const page of pages) {
            if (expected.has(page)) {
              continue;
            }
            // The event is queued as a task, so pending tasks run first.
            const violations = await page.evaluate(
              () =>
                new Promise<string[]>((resolve) => {
                  setTimeout(() => {
                    resolve((window as unknown as GuardedWindow).violations);
                  }, 50);
                }),
            );
            assert.deepEqual(violations, [], "content policy violations");
          }
          assert.deepEqual(errors, [], "page errors");
        } finally {
          for (const page of pages) {
            await page.context().close();
          }
        }
      });
    }
  }
}

export interface DialogLabels {
  readonly open: string;
  readonly title: string;
  readonly field: string;
  readonly cancel: string;
  readonly save: string;
}
export async function openDialog(page: Page, labels: DialogLabels) {
  const opener = page.getByRole("button", { name: labels.open, exact: true });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: labels.title, exact: true });
  await dialog.waitFor();
  return {
    opener: page.getByRole("button", { name: labels.open, exact: true, includeHidden: true }),
    dialog,
    field: dialog.getByRole("textbox", { name: labels.field, exact: true }),
    cancel: dialog.getByRole("button", { name: labels.cancel, exact: true }),
    save: dialog.getByRole("button", { name: labels.save, exact: true }),
  };
}

export const hasFocus = (locator: Locator) =>
  locator.evaluate((element) => element === document.activeElement);
export async function waitForFocus(locator: Locator): Promise<void> {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (await hasFocus(locator)) {
      return;
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });
  }
  assert.fail(`${String(locator)} did not get focus`);
}
export const style = (locator: Locator, name: string) =>
  locator.evaluate(
    (element, property) => getComputedStyle(element).getPropertyValue(property),
    name,
  );
