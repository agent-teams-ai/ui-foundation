import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { expect, test } from "playwright/test";
import { artifacts, capture } from "./playwright.config.ts";

const brands = ["compact", "touch"] as const;
const modes = ["light", "dark"] as const;
const origins = new Map<string, string>();
const servers: ReturnType<typeof createServer>[] = [];
const contentTypes: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
};

test.beforeAll(async ({ browser }, testInfo) => {
  assert.equal(process.platform, "linux", "visual comparisons use Linux Chromium only");
  assert.equal(
    testInfo.config.updateSnapshots,
    capture ? "all" : "none",
    "accepted references cannot be updated by a comparison run",
  );
  for (const brand of brands) {
    const root = path.resolve(import.meta.dirname, "../../../../fixtures", brand, "dist");
    await readFile(path.join(root, "index.html")); // A missing build must fail, not render a 404.
    const server = createServer((request, response) => {
      const pathname = decodeURIComponent(new URL(request.url!, "http://local").pathname);
      const file = path.resolve(root, `.${pathname === "/" ? "/index.html" : pathname}`);
      if (!file.startsWith(root + path.sep)) {
        response.writeHead(404).end();
        return;
      }
      void readFile(file).then(
        (bytes) => {
          return response
            .writeHead(200, {
              "Content-Type": contentTypes[path.extname(file)] ?? "application/octet-stream",
            })
            .end(bytes);
        },
        () => response.writeHead(404).end(),
      );
    });
    servers.push(server);
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });
    origins.set(brand, `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  }
  await mkdir(artifacts, { recursive: true });
  await writeFile(
    path.join(artifacts, "environment.json"),
    JSON.stringify(
      {
        source: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
        browser: browser.version(),
        platform: process.platform,
        architecture: process.arch,
        os: await readFile("/etc/os-release", "utf8"),
        // Built-in fixture families only. Retain the actual CI font resolution for review.
        fonts: await Promise.all(
          ["Verdana,sans-serif", "Georgia,serif", "monospace"].map(async (family) => {
            const file = execFileSync("fc-match", ["-f", "%{file}", family], {
              encoding: "utf8",
            });
            return {
              family,
              file,
              sha256: createHash("sha256")
                .update(await readFile(file))
                .digest("hex"),
            };
          }),
        ),
      },
      null,
      2,
    ) + "\n",
  );
});

test.afterAll(async () => {
  await Promise.all(
    servers.map(
      (server) =>
        new Promise<void>((resolve, reject) => {
          server.close((error) => {
            if (error) {
              reject(error);
            } else {
              resolve();
            }
          });
        }),
    ),
  );
  if (capture) {
    const images = await Promise.all(
      brands.flatMap((brand) =>
        modes.map(async (mode) => {
          const file = `${brand}-${mode}.png`;
          return {
            file,
            sha256: createHash("sha256")
              .update(await readFile(path.join(artifacts, "candidates", file)))
              .digest("hex"),
          };
        }),
      ),
    );
    await writeFile(path.join(artifacts, "images.json"), JSON.stringify(images, null, 2) + "\n");
  }
});

for (const brand of brands) {
  for (const mode of modes) {
    test(`${brand} gallery in ${mode}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      // The touch gallery scrolls inside a native ScrollView on web. Include its final controls.
      if (brand === "touch") {
        await page.setViewportSize({ width: 1280, height: 2800 });
      }
      // The existing gallery uses only built-in fonts and local assets. Refuse external input.
      await page.route("**/*", (route) => {
        const url = new URL(route.request().url());
        return url.origin === origins.get(brand) || url.protocol === "data:"
          ? route.continue()
          : route.abort();
      });
      await page.goto(`${origins.get(brand)}/?view=gallery&theme=${mode}`, {
        waitUntil: "networkidle",
      });
      await expect(page.getByRole("heading", { name: "Controls", exact: true })).toBeVisible();
      await expect(page.getByTestId("lg-field")).toBeVisible();
      const headingColor = await page
        .getByRole("heading", { name: "Controls" })
        .evaluate((element) => getComputedStyle(element).color);
      const red = Number(headingColor.match(/\d+/u)?.[0]);
      assert.equal(red > 128 ? "dark" : "light", mode, "the requested mode is rendered");
      await expect(page.getByRole("textbox", { name: "Off", exact: true })).toBeInViewport({
        ratio: 1,
      });
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      await page.mouse.move(1279, 1199);
      await expect(page.getByRole("textbox", { name: "Email", exact: true })).toHaveValue("");
      await expect(page.getByTestId("presses")).toHaveText("0");
      await expect(page).toHaveScreenshot(`${brand}-${mode}.png`, { fullPage: true });
      assert.deepEqual(errors, [], "gallery page errors");
    });
  }
}
