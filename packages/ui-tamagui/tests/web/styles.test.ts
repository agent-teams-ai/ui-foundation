import assert from "node:assert/strict";
import type { Page } from "playwright";
import { policy, scenario, type ChangedPage } from "./support.ts";

const styled = (page: Page) =>
  page
    .getByRole("button", { name: "Open editor" })
    .evaluate((element) => getComputedStyle(element).backgroundColor !== "rgba(0, 0, 0, 0)");
const ownSheets = (page: Page) =>
  page.evaluate(() => {
    const own = document.querySelectorAll<HTMLStyleElement>("#ui-theme-styles");
    return {
      count: own.length,
      first: document.head.firstElementChild === own[0],
      filled: Boolean(own[0]?.sheet?.cssRules.length),
    };
  });
const installed = { count: 1, first: true, filled: true };

scenario(
  "a server style that the policy refuses does not count as installed",
  async ({ open }) => {
    const changed: ChangedPage = {
      errors: [],
      html: (html) =>
        html.replace("<head>", '<head><style data-href="tamagui-css">:root{--refused:1}</style>'),
    };
    const page = await open("/", {}, changed);
    const refused = await page.evaluate(
      () =>
        document.querySelector<HTMLStyleElement>("style[data-href]")!.sheet?.cssRules.length ?? 0,
    );
    assert.equal(refused, 0, "the policy refused the server style");
    assert.deepEqual(await ownSheets(page), installed);
    assert.equal(await styled(page), true);
    assert.deepEqual(changed.errors, []);
  },
  "compact",
);

scenario(
  "a policy without the hash of an empty style is reported",
  async ({ open }) => {
    const changed: ChangedPage = { errors: [], policy: policy.replace(/ 'sha256-[^']+'/u, "") };
    const page = await open("/", {}, changed);
    assert.deepEqual(changed.errors, ["The content policy must allow an empty style element"]);
    assert.equal((await ownSheets(page)).count, 0, "nothing is left behind");
  },
  "compact",
);

scenario(
  "a second installation replaces the first",
  async ({ open }) => {
    const page = await open("/?reinstall");
    assert.deepEqual(await ownSheets(page), installed);
    assert.equal(await styled(page), true);
  },
  "compact",
);
