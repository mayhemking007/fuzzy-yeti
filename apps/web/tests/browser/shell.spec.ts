import { tools } from "../../src/catalogue";
import { test, expect } from "@playwright/test";
import { returnFromView, openView, origin, sample, serve } from "./export";
test.beforeEach(serve);
test("local file, error recovery, cancellation and workspace continuity", async ({
  page,
}) => {
  const leaks: string[] = [];
  page.context().on("request", (r) => {
    // WebKit reports browser-local cover object URLs as requests.
    if (r.method() === "GET" && r.url().startsWith("blob:" + origin + "/"))
      return;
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
  await expect(page.locator(".sample,.drop")).toHaveCount(0);
  const preview = await openView(
    page,
    page.locator(".selected").getByText("Device Preview"),
  );
  await expect(
    preview.getByRole("heading", { name: "Device Preview" }),
  ).toBeVisible();
  await expect(preview.getByText("private.kepub.epub")).toBeVisible();
  await expect(page.locator(".selected")).toBeVisible();
  await returnFromView(preview, "Close reading tab");

  await page.getByText("Remove Book").click();
  await expect(page.getByText("private.kepub.epub")).toHaveCount(0);
  expect(leaks).toEqual([]);
});
test("sample, drag and drop, and theme persistence", async ({ page }) => {
  await page.getByText("Try a sample book").click();
  await page.getByLabel("Back to EPUB Reader").click();
  await page.locator("aside").getByText("Home", { exact: true }).click();
  await expect(page.locator(".selected")).toHaveCount(0);
  await expect(page.locator(".drop")).toBeVisible();
  await expect(page.locator(".sample")).toBeVisible();
  const transfer = await page.evaluateHandle((bytes) => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array(bytes)], "dropped.epub"));
    return data;
  }, Array.from(sample));
  await page.locator(".drop").dispatchEvent("drop", { dataTransfer: transfer });

  await expect(page.getByText("dropped.epub")).toBeVisible();
  await page.getByLabel("Dark theme").click();
  await page.reload();
  await expect(page.getByLabel("Dark theme")).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(page.locator(".selected")).toHaveCount(0);
  await page.getByLabel("Open settings").click();
  await page
    .getByRole("button", { name: "Reset application preferences" })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Reset application preferences" })
    .click();
  await expect(page.getByLabel("Dark theme")).toHaveAttribute(
    "aria-checked",
    "false",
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
  await page
    .locator(".drawer")
    .getByRole("link", { name: "All Tools", exact: true })
    .click();
  await expect(page.locator(".tool-card")).toHaveCount(9);
  for (const href of await page
    .locator(".tool-card")
    .evaluateAll((rows) => rows.map((row) => row.getAttribute("href")))) {
    await page.goto(origin + href);
    const tool = tools.find((t) => href === t.route || href === t.route + "/");
    expect(tool).toBeDefined();
    const name =
      tool?.sampleAction ??
      (tool?.id === "article-to-epub" ? "Continue to editor" : "Start writing");
    await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
  }
});

test("a blocked reading tab falls back to the selected book in place", async ({
  page,
}) => {
  await page.evaluate(() => {
    window.open = () => null;
  });
  await page.getByLabel("Book file").setInputFiles({
    name: "fallback.epub",
    mimeType: "application/epub+zip",
    buffer: sample,
  });
  await page.getByText("Read Book").click();
  await expect(page.locator(".reader")).toBeVisible();
  await page.getByLabel("Back to EPUB Reader").click();
  await expect(page.locator(".selected")).toContainText("fallback.epub");
});
