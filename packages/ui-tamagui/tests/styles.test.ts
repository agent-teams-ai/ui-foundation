import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { TextField } from "@agent-teams/ui-tamagui";
import { createUiConfig } from "@agent-teams/ui-tamagui/config";
import { themeRoles, type Theme } from "@agent-teams/ui-theme";
import { chromium, firefox, webkit, type Browser, type Page } from "playwright";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createTamagui, TamaguiProvider } from "tamagui";

const engines = { chromium, firefox, webkit };
const selected = (process.env["ENGINES"] ?? "chromium,firefox,webkit").split(
  ",",
) as (keyof typeof engines)[];
const browsers = new Map<string, Browser>();
const cssA = ":root { --host-a: 1; }";
const cssB = ":root { --host-b: 2; }";
let origin: string;
const server = createServer();
const hash = (value: string) => createHash("sha256").update(value).digest("base64");
let serverHtml: string;
let configCss: string;

before(async () => {
  const theme = Object.fromEntries(themeRoles.map((role) => [role, "#000000"])) as Theme;
  const config = createTamagui(createUiConfig({ themes: { standalone: theme } }));
  // The client installer runs before the first render, as did this provider's getCSS call.
  configCss = config.getCSS();
  serverHtml = renderToString(
    createElement(
      TamaguiProvider,
      { config, defaultTheme: "standalone" },
      createElement(TextField, { label: "SSR entry", value: "A", onChange: () => {} }),
    ),
  );
  const serverCss = [...serverHtml.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gu)]
    .map((match) => match[1])
    .join("");
  assert.notEqual(serverCss, "", "the real provider emitted a server stylesheet");
  const serverAttributeHashes = [...serverHtml.matchAll(/\sstyle="([^"]*)"/gu)].map(
    (match) => `'sha256-${hash(match[1]!)}'`,
  );
  const script = await readFile(
    new URL("../dist/styles/installThemeStyles.js", import.meta.url),
    "utf8",
  );
  server.on("request", (request, response) => {
    const url = new URL(request.url!, "http://localhost");
    if (url.pathname === "/installer.js") {
      response.writeHead(200, { "Content-Type": "text/javascript" }).end(script);
      return;
    }
    const css = url.pathname === "/ssr" ? serverCss : url.searchParams.get("css");
    const attributePolicy =
      url.pathname === "/ssr" && serverAttributeHashes.length > 0
        ? `'unsafe-hashes' ${serverAttributeHashes.join(" ")}`
        : "'none'";
    response
      .writeHead(200, {
        "Content-Type": "text/html",
        "Content-Security-Policy": `default-src 'self'; script-src 'self'; style-src 'sha256-${hash("")}' 'sha256-${hash(css ?? "")}' ; style-src-attr ${attributePolicy}`,
      })
      .end(
        url.pathname === "/ssr"
          ? `<!doctype html><head><meta name="ui-theme-owner" content="ssr-host"></head><body>${serverHtml}</body>`
          : `<!doctype html><head>${css === null ? "" : `<style data-href="tamagui-css">${css}</style>`}</head><body></body>`,
      );
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(async () => {
  for (const browser of browsers.values()) {
    await browser.close();
  }
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error !== undefined) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
});

async function install(
  page: Page,
  ownerId: string,
  cssText: string,
  failRead = false,
  reloadModule = false,
) {
  return page.evaluate(
    async ({ owner, css, fail, reload }) => {
      const entry = reload ? "/installer.js?reload" : "/installer.js";
      const { installThemeStyles } = (await import(
        entry
      )) as typeof import("../dist/styles/installThemeStyles.js");
      let reads = 0;
      try {
        const result = installThemeStyles(owner, () => {
          reads++;
          if (fail) {
            throw new Error("Host CSS unavailable");
          }
          return css;
        });
        return { result, reads, error: "" };
      } catch (error) {
        return { result: false, reads, error: (error as Error).message };
      }
    },
    { owner: ownerId, css: cssText, fail: failRead, reload: reloadModule },
  );
}
async function values(page: Page) {
  return page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return [style.getPropertyValue("--host-a").trim(), style.getPropertyValue("--host-b").trim()];
  });
}

for (const engine of selected) {
  async function check(css: string | undefined, run: (page: Page) => Promise<void>, ssr = false) {
    let browser = browsers.get(engine);
    if (!browser) {
      browsers.set(engine, (browser = await engines[engine].launch()));
    }
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript(() => {
      const violations: string[] = [];
      (window as unknown as { stylePolicyViolations: string[] }).stylePolicyViolations = violations;
      document.addEventListener("securitypolicyviolation", (event) => {
        violations.push(event.effectiveDirective);
      });
    });
    try {
      await page.goto(
        `${origin}/${ssr ? "ssr" : css === undefined ? "" : `?css=${encodeURIComponent(css)}`}`,
        { waitUntil: "domcontentloaded" },
      );
      await run(page);
      const violations = await page.evaluate(
        () =>
          new Promise<string[]>((resolve) => {
            setTimeout(() => {
              resolve(
                (window as unknown as { stylePolicyViolations: string[] }).stylePolicyViolations,
              );
            }, 0);
          }),
      );
      assert.deepEqual(violations, []);
    } finally {
      await context.close();
    }
  }

  void test(`style owner rejects another Host without replacing its sheet [${engine}]`, async () => {
    await check(undefined, async (page) => {
      assert.equal((await install(page, "host-a", cssA)).result, true);
      assert.match((await install(page, "", cssB)).error, /UI_THEME_STYLES_INVALID_OWNER/u);
      const conflict = await install(page, "host-b", cssB, false, true);
      assert.match(conflict.error, /UI_THEME_STYLES_OWNER_CONFLICT/u);
      assert.equal(conflict.reads, 0);
      assert.deepEqual(await values(page), ["1", ""]);
      assert.equal(await page.locator("#ui-theme-styles").count(), 1);
    });
  });

  void test(`same-owner hot reload is transactional [${engine}]`, async () => {
    await check(undefined, async (page) => {
      await install(page, "host-a", cssA);
      assert.equal((await install(page, "host-a", cssB, true)).error, "Host CSS unavailable");
      assert.deepEqual(await values(page), ["1", ""]);
      assert.match((await install(page, "host-a", "")).error, /UI_THEME_STYLES_EMPTY/u);
      assert.deepEqual(await values(page), ["1", ""]);
      assert.equal((await install(page, "host-a", cssB, false, true)).result, true);
      assert.deepEqual(await values(page), ["", "2"]);
      assert.equal(await page.locator("#ui-theme-styles").count(), 1);
    });
  });

  void test(`server CSS must match the entire Host config [${engine}]`, async () => {
    await check(cssA, async (page) => {
      assert.deepEqual(await values(page), ["1", ""]);
      assert.match(
        (await install(page, "host-b", `${cssA}${cssB}`)).error,
        /UI_THEME_STYLES_CONFIG_CONFLICT/u,
      );
      assert.match((await install(page, "host-b", cssB)).error, /UI_THEME_STYLES_CONFIG_CONFLICT/u);
      assert.equal(await page.locator("[data-ui-theme-owner]").count(), 0);
      assert.deepEqual(await values(page), ["1", ""]);
      assert.equal((await install(page, "host-a", cssA)).result, true);
      assert.equal(await page.locator('[data-ui-theme-owner="host-a"]').count(), 1);
      assert.match((await install(page, "host-b", cssA)).error, /UI_THEME_STYLES_OWNER_CONFLICT/u);
      assert.equal((await install(page, "host-a", cssB)).result, true);
      assert.deepEqual(await values(page), ["", "2"]);
    });
  });

  void test(`the real Tamagui server sheet is adopted by its Host [${engine}]`, async () => {
    await check(
      undefined,
      async (page) => {
        assert.equal(await page.getByRole("textbox", { name: "SSR entry" }).inputValue(), "A");
        assert.match(
          (await install(page, "foreign-host", configCss)).error,
          /UI_THEME_STYLES_OWNER_CONFLICT/u,
        );
        assert.match(
          (await install(page, "ssr-host", cssB)).error,
          /UI_THEME_STYLES_CONFIG_CONFLICT/u,
        );
        const incompatible = configCss.replace(/#0{3,6}\b/gu, "#123456");
        assert.notEqual(
          incompatible,
          configCss,
          "the probe changes actual theme rules after the shared defaults",
        );
        assert.match(
          (await install(page, "ssr-host", incompatible)).error,
          /UI_THEME_STYLES_CONFIG_CONFLICT/u,
        );
        const result = await install(page, "ssr-host", configCss);
        assert.deepEqual(result, { result: true, reads: 1, error: "" });
        assert.equal(await page.locator('style[data-ui-theme-owner="ssr-host"]').count(), 1);
        assert.equal(await page.locator("#ui-theme-styles").count(), 0, "server CSS is retained");
        const field = page.getByRole("textbox", { name: "SSR entry" });
        const height = await field.evaluate((element) => getComputedStyle(element).minHeight);
        assert.equal((await install(page, "ssr-host", configCss)).result, true);
        assert.equal(
          await page.locator("#ui-theme-styles").count(),
          0,
          "unchanged CSS keeps the server sheet",
        );
        assert.equal((await install(page, "ssr-host", `${configCss}${cssB}`)).result, true);
        assert.deepEqual(await values(page), ["", "2"]);
        assert.equal(
          await field.evaluate((element) => getComputedStyle(element).minHeight),
          height,
          "same-owner HMR preserves the atomic styles generated by server rendering",
        );
        await page.evaluate(() => {
          const marker = document.createElement("meta");
          marker.name = "ui-theme-owner";
          marker.content = "foreign-host";
          document.head.append(marker);
        });
        const conflict = await install(page, "ssr-host", configCss);
        assert.match(conflict.error, /UI_THEME_STYLES_OWNER_CONFLICT/u);
        assert.equal(conflict.reads, 0, "conflicting server markers fail before reading CSS");
        assert.deepEqual(await values(page), ["", "2"]);
      },
      true,
    );
  });
}
