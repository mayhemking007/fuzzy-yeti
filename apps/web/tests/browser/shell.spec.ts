import { test, expect } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { resolve, sep } from "node:path";
const origin = "http://workshop.test";
const out = resolve("apps/web/out");
const sample = readFileSync(resolve(out, "the-quiet-peak.epub"));
test.beforeEach(async ({ page }) => {
  // Serve the actual export from disk and reject all requests outside it.
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    const path = decodeURIComponent(url.pathname);
    const file = resolve(
      out,
      "." + path + (path.endsWith("/") ? "index.html" : ""),
    );
    if (
      url.origin !== origin ||
      !file.startsWith(out + sep) ||
      !existsSync(file)
    )
      return route.abort();
    await route.fulfill({ path: file });
  });
  await page.goto(origin);
});
test("local file, error recovery, cancellation and workspace continuity", async ({
  page,
}) => {
  const leaks: string[] = [];
  page.on("request", (r) => {
    if (
      !r.url().startsWith(origin + "/") ||
      !["GET", "HEAD"].includes(r.method()) ||
      /private|application%2Febub|The%20Quiet%20Peak/i.test(r.url()) ||
      JSON.stringify(r.headers()).includes("private.kepub.epub") ||
      r.postData()
    )
      leaks.push(r.method() + " " + r.url());
  });
  const input = page.getByLabel("Book file");
  await input.setInputFiles({
    name: "private.kepub.epub",
    mimeType: "application/epub+zip",
    buffer: sample,
  });
  await expect(page.getByText(/KEPUB selected/)).toBeVisible();
  await expect(
    page.locator(".selected").getByText("EPUB to KEPUB"),
  ).toHaveCount(0);
  await input.setInputFiles({
    name: "bad.epub",
    mimeType: "text/plain",
    buffer: Buffer.from("bad"),
  });
  await expect(page.locator("main").getByRole("alert")).toContainText("header");
  page.once("dialog", (d) => d.dismiss());
  await page.getByText("Select sample").click();
  await page.locator(".selected").getByText("Device preview").click();
  await expect(
    page.getByRole("heading", { name: "Device preview" }),
  ).toBeVisible();
  await expect(page.getByText("private.kepub.epub")).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByLabel("Clear selection").click();
  await expect(page.getByText("private.kepub.epub")).toHaveCount(0);
  expect(leaks).toEqual([]);
});
test("sample, drag and drop, and theme persistence", async ({ page }) => {
  await page.getByText("Select sample").click();
  await expect(page.getByText("The Quiet Peak.epub")).toBeVisible();
  const transfer = await page.evaluateHandle((bytes) => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array(bytes)], "dropped.epub"));
    return data;
  }, Array.from(sample));
  page.once("dialog", (d) => d.accept());
  await page.locator(".drop").dispatchEvent("drop", { dataTransfer: transfer });
  await expect(page.getByText("dropped.epub")).toBeVisible();
  await page.getByLabel("Dark theme").click();
  await page.reload();
  await expect(page.getByLabel("Dark theme")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator(".selected")).toHaveCount(0);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByText("Clear local data").click();
  await expect(page.getByLabel("Light theme")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
test("navigation, drawer keyboard focus and responsive layout", async ({
  page,
}) => {
  await page.getByLabel("Collapse navigation").click();
  await page.getByLabel("Expand navigation").click();
  for (const width of [1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  const menu = page.getByLabel("Open navigation");
  await menu.click();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await page.getByRole("link", { name: "All tools", exact: true }).click();
  await expect(page.locator(".row")).toHaveCount(9);
  for (const href of await page
    .locator(".row")
    .evaluateAll((rows) => rows.map((row) => row.getAttribute("href")))) {
    await page.goto(origin + href);
    await expect(page.getByText("Coming later")).toBeVisible();
  }
});
