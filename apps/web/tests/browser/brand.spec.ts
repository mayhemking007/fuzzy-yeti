import { test, expect } from "@playwright/test";
import { serve, origin, sample } from "./export";
test.beforeEach(serve);
test("brand links, icons and empty book selection", async ({ page }) => {
  const mark = page.locator("aside .brand a img");
  await expect(mark).toBeVisible();
  await expect(page.locator(".footer-brand img")).toHaveAttribute(
    "src",
    "/brand/optimized/fuzzy-yeti.webp",
  );
  for (const size of [16, 32]) {
    const icon = page.locator(
      'link[rel="icon"][sizes="' + size + "x" + size + '"]',
    );
    expect(
      await icon.evaluate(async (node) => {
        const img = new Image();
        img.src = (node as HTMLLinkElement).href;
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      }),
    ).toEqual([size, size]);
  }
  await page.getByLabel("Collapse navigation").click();
  await expect(page.getByLabel("Expand navigation")).toBeVisible();
  await expect(mark).toBeVisible();
  await expect(page.locator(".upload-icon")).toBeVisible();
  await expect(page.locator(".drop img")).toHaveCount(0);
  await expect(page.locator(".welcome img")).toBeVisible();
  await page.getByLabel("Book file").setInputFiles({
    name: "local.epub",
    mimeType: "application/epub+zip",
    buffer: sample,
  });
  await expect(page.locator(".upload-icon")).toHaveCount(0);
  await expect(page.locator(".welcome img")).toHaveCount(0);
});
test("compact pages display their own decorative artwork", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(origin + "/feedback/");
  await expect(page).toHaveURL(/contact\/\?reason=feedback/);
  for (const [path, variant] of Object.entries({
    "/about/": "friendly",

    "/contact/": "messenger",
    "/support/": "coffee-lover",
    "/help/": "curious",
    "/404.html": "confused",
  })) {
    await page.goto(origin + path);
    await expect(page.locator(".mobilebrand img")).toBeVisible();
    const art = page.locator('img[src*="/optimized/yeti-"]');
    await expect(art).toHaveAttribute(
      "src",
      "/brand/optimized/yeti-" + variant + ".webp",
    );
    await expect(art).toHaveAttribute("alt", "");
    await art.scrollIntoViewIfNeeded();
    await art.evaluate((node) => (node as HTMLImageElement).decode());
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  }
});
