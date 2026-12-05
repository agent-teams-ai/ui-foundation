import assert from "node:assert/strict";
import { expect } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";

export interface BrowserWitness {
  readonly name: string;
  readonly host: string;
  readonly outcome: "passed";
}

const hosts = [
  {
    name: "catalogue", label: "Produce", identity: "catalogue-product", second: "Kiwi",
    result: "Produce: kiwi", untouched: "No produce selected",
    recovery: "Catalogue recovery", recovered: "Catalogue remains usable",
  },
  {
    name: "administration", label: "Department", identity: "administration-department",
    second: "Operations", result: "Department: operations", untouched: "No department selected",
    recovery: "Administration recovery", recovered: "Administration remains usable",
  },
] as const;

export async function qualifyBrowser(browser: Browser, baseUrl: string): Promise<BrowserWitness[]> {
  const witnesses: BrowserWitness[] = [];
  async function scenario(host: string, name: string, execute: (page: Page) => Promise<void>): Promise<void> {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      await page.goto(`${baseUrl}/${host}/`);
      await execute(page);
      assert.deepEqual(errors, [], `${host}/${name}: uncaught browser errors`);
      witnesses.push({ host, name, outcome: "passed" });
      process.stdout.write(`PASS ${host}/${name}\n`);
    } finally {
      await page.close();
    }
  }

  for (const host of hosts) {
    await scenario(host.name, "keyboard-selection-and-aria", async (page) => {
      const input = page.getByRole("combobox", { name: host.label, exact: true });
      await input.focus();
      await input.press("ArrowDown");
      await expect(input).toHaveAttribute("aria-expanded", "true");
      const controls = await input.getAttribute("aria-controls");
      assert.ok(controls, "Open input names the controlled listbox");
      const listbox = page.getByRole("listbox", { name: host.label, exact: true });
      await expect(listbox).toBeVisible();
      await expect(listbox).toHaveAttribute("id", controls);
      await input.press("ArrowDown");
      const second = page.getByRole("option", { name: host.second, exact: true });
      const optionId = await second.getAttribute("id");
      assert.ok(optionId, "Highlighted option has an accessible target");
      await expect(input).toHaveAttribute("aria-activedescendant", optionId);
      await input.press("Enter");
      await expect(page.locator("#selection")).toHaveText(host.result);
      await expect(page.locator("#selection")).toHaveAttribute("data-events", "1");
      await expect(input).toHaveAttribute("aria-expanded", "false");
      await expect(input).toBeFocused();
      if (host.name === "catalogue") assert.equal(await page.locator("#selection").getAttribute("data-submitted"), null);
    });

    await scenario(host.name, "escape-does-not-commit", async (page) => {
      const input = page.getByRole("combobox", { name: host.label, exact: true });
      await input.focus();
      await input.press("ArrowDown");
      await input.press("ArrowDown");
      await input.press("Escape");
      await expect(input).toHaveAttribute("aria-expanded", "false");
      await expect(input).toBeFocused();
      await expect(page.locator("#selection")).toHaveText(host.untouched);
      await expect(page.locator("#selection")).toHaveAttribute("data-events", "0");
    });

    await scenario(host.name, "empty-results-do-not-select", async (page) => {
      const input = page.getByRole("combobox", { name: host.label, exact: true });
      await input.fill("no-such-choice");
      await expect(input).toHaveAttribute("aria-expanded", "true");
      await expect(page.getByRole("option")).toHaveCount(0);
      await expect(page.locator(`[data-fixture-status="${host.identity}"]`)).toHaveText("No matching choices");
      await expect(page.getByRole("status").filter({ hasText: "No matching choices" })).toBeVisible();
      await input.press("Enter");
      await expect(page.locator("#selection")).toHaveText(host.untouched);
      await expect(page.locator("#selection")).toHaveAttribute("data-events", "0");
    });

    await scenario(host.name, "owned-disposal-and-twelve-remounts", async (page) => {
      const input = page.getByRole("combobox", { name: host.label, exact: true });
      const detached = await input.elementHandle();
      assert.ok(detached);
      for (let cycle = 0; cycle < 12; cycle += 1) {
        await input.focus();
        await input.press("ArrowDown");
        await expect(page.getByRole("listbox", { name: host.label, exact: true })).toBeVisible();
        await page.getByRole("button", { name: "Remove picker", exact: true }).click();
        await expect(input).toHaveCount(0);
        await expect(page.locator(`[data-fixture-portal="${host.identity}"]`)).toHaveCount(0);
        await expect(page.getByRole("button", { name: host.recovery, exact: true })).toBeFocused();
        await page.getByRole("button", { name: "Restore picker", exact: true }).click();
        await expect(input).toHaveCount(1);
        await expect(page.locator(`[data-fixture-portal="${host.identity}"]`)).toHaveCount(1);
      }
      await detached.evaluate((element) => {
        for (const key of ["ArrowDown", "ArrowDown", "Enter"]) {
          element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
        }
      });
      await expect(page.locator("#selection")).toHaveAttribute("data-events", "0");
      await input.focus();
      await input.press("ArrowDown");
      await input.press("ArrowDown");
      await input.press("Enter");
      await expect(page.locator("#selection")).toHaveText(host.result);
      await expect(page.locator("#selection")).toHaveAttribute("data-events", "1");
      await page.getByRole("button", { name: "Remove picker", exact: true }).click();
      await page.getByRole("button", { name: host.recovery, exact: true }).press("Enter");
      await expect(page.locator("#selection")).toHaveText(host.recovered);
      await detached.dispose();
    });
  }

  await scenario("catalogue", "disabled-option-and-instance-isolation", async (page) => {
    const produce = page.getByRole("combobox", { name: "Produce", exact: true });
    await produce.focus();
    await produce.press("ArrowDown");
    const disabled = page.getByRole("option", { name: "Unavailable", exact: true });
    await expect(disabled).toHaveAttribute("aria-disabled", "true");
    const disabledId = await disabled.getAttribute("id");
    assert.ok(disabledId);
    await produce.press("ArrowDown");
    await produce.press("ArrowDown");
    await expect(produce).toHaveAttribute("aria-activedescendant", await page.getByRole("option", { name: "Pear", exact: true }).getAttribute("id") ?? "missing");
    await produce.press("ArrowDown");
    await expect(produce).not.toHaveAttribute("aria-activedescendant", disabledId);
    await produce.press("Escape");
    await expect(page.locator("#selection")).toHaveText("No produce selected");
    const drink = page.getByRole("combobox", { name: "Drink", exact: true });
    await drink.focus();
    await drink.press("ArrowDown");
    await drink.press("ArrowDown");
    await drink.press("Enter");
    await expect(page.locator("#drink-selection")).toHaveText("Drink: tea");
    await expect(page.locator("#selection")).toHaveAttribute("data-events", "0");
    await page.getByRole("button", { name: "Remove picker", exact: true }).click();
    await expect(drink).toHaveCount(1);
    await expect(page.locator('[data-fixture-portal="catalogue-drink"]')).toHaveCount(1);
    await drink.focus();
    await drink.press("ArrowDown");
    await expect(page.getByRole("listbox", { name: "Drink", exact: true })).toBeVisible();
  });

  await scenario("administration", "host-owned-async-options-in-rtl", async (page) => {
    await page.getByRole("button", { name: "Load departments", exact: true }).click();
    await expect(page.locator("#load-status")).toHaveText("2 departments loaded");
    await expect(page.locator('[data-fixture="administration-department"]')).toHaveAttribute("dir", "rtl");
    const input = page.getByRole("combobox", { name: "Department", exact: true });
    await input.focus();
    await input.press("ArrowDown");
    await input.press("ArrowDown");
    await input.press("Enter");
    await expect(page.locator("#selection")).toHaveText("Department: research");
  });

  await scenario("administration", "removed-host-cancels-request-before-remount", async (page) => {
    let release: (() => void) | undefined;
    const held = new Promise<void>((resolve) => { release = resolve; });
    let observed: (() => void) | undefined;
    const requested = new Promise<void>((resolve) => { observed = resolve; });
    let finished: (() => void) | undefined;
    const completed = new Promise<void>((resolve) => { finished = resolve; });
    await page.route("**/choices.json", async (route) => {
      observed?.();
      await held;
      // The test has already observed the Host's cancellation before releasing this response.
      await route.fulfill({ json: [{ id: "late", label: "Late stale choice" }] });
      finished?.();
    });
    const cancelled = page.waitForEvent("requestfailed", { predicate: (request) => request.url().endsWith("/choices.json") });
    await page.getByRole("button", { name: "Load departments", exact: true }).click();
    await requested;
    await page.getByRole("button", { name: "Remove picker", exact: true }).click();
    const failedRequest = await cancelled;
    assert.match(failedRequest.failure()?.errorText ?? "", /ABORTED|cancelled/i);
    await page.getByRole("button", { name: "Restore picker", exact: true }).click();
    release?.();
    await completed;
    const input = page.getByRole("combobox", { name: "Department", exact: true });
    await input.focus();
    await input.press("ArrowDown");
    await expect(page.getByRole("option", { name: "Finance", exact: true })).toBeVisible();
    await expect(page.getByRole("option", { name: "Late stale choice", exact: true })).toHaveCount(0);
    await expect(page.locator("#selection")).toHaveAttribute("data-events", "0");
  });

  assert.equal(witnesses.length, 11, "The complete bounded browser inventory must execute");
  return witnesses;
}
