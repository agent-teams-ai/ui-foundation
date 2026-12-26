// The dialog scenario in the Electron shell, on the built compact fixture. Run it with `pnpm test:electron`.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { _electron } from "playwright";

// The version that the shell is checked with. In Node the package exports the path of the binary.
const require = createRequire(
  path.resolve(import.meta.dirname, "../../../electron-shell/package.json"),
);
const app = await _electron.launch({
  executablePath: require("electron") as string,
  args: [path.join(import.meta.dirname, "main.mjs")],
  env: {
    ...process.env,
    FIXTURE_ROOT: path.resolve(import.meta.dirname, "../../../../fixtures/compact/dist"),
  },
});
try {
  const page = await app.firstWindow();
  // The window exists before its own load ends, and that load and `goto` would abort each other.
  await app.evaluate(async () => {
    await (globalThis as { windowLoaded?: Promise<unknown> }).windowLoaded;
  });
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      problems.push(message.text());
    }
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      console.error(`CSP ${event.effectiveDirective}`);
    });
  });
  const response = await page.goto("app://local/?saveDelay=1000", { waitUntil: "networkidle" });
  assert.match(
    (await response!.allHeaders())["content-security-policy"] ?? "",
    /style-src 'self' .*form-action 'none'/u,
    "the policy of the shell",
  );
  const focused = (name: string) =>
    page.waitForFunction(
      (expected) =>
        (document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.tagName) ===
        expected,
      name,
      { timeout: 3000 },
    );

  const opener = page.getByRole("button", { name: "Open editor" });
  const dialog = page.getByRole("dialog", { name: "Rename project" });
  const field = dialog.getByRole("textbox", { name: "Project name" });
  // Initial focus, opened with the keyboard and with the pointer. Nothing here moves it by hand.
  for (const how of ["keyboard", "pointer"]) {
    if (how === "keyboard") {
      await opener.focus();
      await page.keyboard.press("Enter");
    } else {
      await opener.click();
    }
    await dialog.waitFor();
    await focused("INPUT");
    await page.keyboard.type(how);
    assert.equal(
      await field.inputValue(),
      how,
      "typing right after opening replaces the selected value",
    );
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await focused("Open editor");
  }

  await opener.click();
  await field.fill("");
  await dialog.getByRole("button", { name: "Save" }).click();
  await dialog.getByText("A value is required").waitFor();
  await focused("INPUT");
  await field.fill("draft");
  await dialog.getByRole("button", { name: "Switch theme" }).click();
  assert.equal(await field.inputValue(), "draft");
  await field.fill("reject");
  await field.press("Enter");
  await dialog.getByText("Saving…").waitFor();
  await focused("INPUT"); // kept by the read-only field
  await page.keyboard.press("Escape");
  await dialog.getByText("Save failed. Try again.").waitFor();
  await field.fill("desktop value");
  await dialog.getByRole("button", { name: "Save" }).click();
  await dialog.getByText("Saving…").waitFor();
  await focused("Save"); // kept by the pending button
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await page.getByTestId("saved-value").innerText(), "desktop value");
  assert.equal(await page.getByTestId("attempts").innerText(), "2");
  await focused("Open editor");
  assert.deepEqual(problems, []);
  console.log(
    `PASS Electron ${await app.evaluate(() => process.versions.electron)} on ${process.platform}`,
  );
} finally {
  await app.close();
}
