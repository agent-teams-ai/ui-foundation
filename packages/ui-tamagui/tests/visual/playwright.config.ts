import path from "node:path";
import { tmpdir } from "node:os";
import { defineConfig } from "playwright/test";

export const capture = process.env["UI_VISUAL_MODE"] === "capture";
export const artifacts = path.resolve(
  process.env["UI_VISUAL_ARTIFACT_DIR"] ?? path.join(tmpdir(), "ui-visual"),
);

// Reference images may only be proposed by the Linux CI capture workflow.
if (capture && (process.platform !== "linux" || process.env["GITHUB_ACTIONS"] !== "true")) {
  throw new Error("Visual reference candidates must be rendered by the Linux CI workflow");
}

export default defineConfig({
  testDir: import.meta.dirname,
  testMatch: "gallery.spec.ts",
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 60_000,
  // Capture writes to a separate artifact directory, never to accepted references.
  snapshotPathTemplate: capture
    ? path.join(artifacts, "candidates", "{arg}{ext}")
    : path.join(import.meta.dirname, "references", "{arg}{ext}"),
  updateSnapshots: capture ? "all" : "none",
  outputDir: path.join(artifacts, "results"),
  reporter: [["list"], ["html", { outputFolder: path.join(artifacts, "report"), open: "never" }]],
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      scale: "css",
      maxDiffPixels: 0,
      threshold: 0,
    },
  },
  use: {
    // No channel override: use the Chromium revision pinned by playwright + its lockfile.
    browserName: "chromium",
    viewport: { width: 1280, height: 1200 },
    deviceScaleFactor: 1,
    locale: "en-US",
    timezoneId: "UTC",
    colorScheme: "light",
    reducedMotion: "reduce",
    serviceWorkers: "block",
    trace: "retain-on-failure",
  },
});
