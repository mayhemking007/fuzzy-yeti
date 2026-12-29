import { test, expect, type Page } from "@playwright/test";
import { openView, serve, origin } from "./export";
test.beforeEach(serve);
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const store = (p: Page) => p.evaluate(() => ({ ...localStorage }));
const screen = (p: Page) => p.locator('iframe[title="Reading surface"]');
async function open(p: Page, name: string) {
  await p.goto(origin + "/ebook-preview/");
  await p
    .getByLabel("Book file")
    .setInputFiles("apps/web/tests/fixtures/" + name + ".epub");
  await expect(p.frameLocator("iframe").getByText("First snow")).toBeVisible();
}
test("zoom is visual, rotation and presets reflow content", async ({
  page,
}) => {
  await open(page, "three");
  await expect(page.getByText(/Approximate device preview/)).toBeVisible();
  const surface = screen(page);
  await expect(surface).toHaveJSProperty("clientWidth", 536);
  await expect(surface).toHaveJSProperty("clientHeight", 724);
  await button(page, "Next page").click();
  await expect(page.locator(".progress")).toContainText("Page 2 of");
  const width = (await surface.boundingBox())!.width;
  const before = await page.locator(".progress").innerText();
  await button(page, "Zoom in").click();
  await expect
    .poll(async () => (await surface.boundingBox())!.width)
    .toBeGreaterThan(width);
  await expect(surface).toHaveJSProperty("clientWidth", 536);
  await expect(page.locator(".progress")).toHaveText(before);
  await button(page, "Fit to screen").click();
  await button(page, "Landscape").click();
  await expect(surface).toHaveJSProperty("clientWidth", 724);
  await expect(surface).toHaveJSProperty("clientHeight", 536);
  await button(page, "Kindle").click();
  await button(page, "Scribe (2024)").click();
  await expect(surface).toHaveJSProperty("clientWidth", 930);
  await expect(page.getByRole("checkbox")).toBeChecked();
  await button(page, "Mobile").click();
  await expect(surface).toHaveJSProperty("clientWidth", 390);
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await button(page, "Tablet").click();
  await expect(surface).toHaveJSProperty("clientWidth", 768);
  await button(page, "Desktop").click();
  await expect(surface).toHaveJSProperty("clientWidth", 1366);
  await expect(page.locator(".progress")).not.toHaveText(before);
  await button(page, "Contents").click();
  await button(page, "Thaw").click();
  await expect(page.locator(".preview-chapter")).toHaveText("Thaw");
  await button(page, "Kobo").click();
  await expect(page.locator(".preview-chapter")).toHaveText("Thaw");
  expect(await store(page)).toEqual({});
});
test("preview hands off the passage without writing reader preferences or progress", async ({
  page,
}) => {
  await page.getByLabel("Dark theme").click();
  await page
    .getByLabel("Book file")
    .setInputFiles("apps/web/tests/fixtures/kobo.kepub.epub");
  const workshop = page;
  page = await openView(workshop, workshop.getByText("Read Book"));
  await expect(workshop.locator(".selected")).toBeVisible();
  expect(await page.evaluate(() => window.opener === null)).toBe(true);
  await button(page, "Next chapter").click();
  await button(page, "Reading settings").click();
  await button(page, "Sepia").click();
  await button(page, "Close settings").click();
  await expect(page.locator(".running")).toHaveText("Thaw");
  const saved = await store(page);
  await page.getByRole("link", { name: "Device Preview" }).click();
  await expect(page.locator(".preview-chapter")).toHaveText("Thaw");
  await button(page, "Previous chapter").click();
  await button(page, "Dark").click();
  await page.getByRole("slider", { name: /Font size/ }).press("ArrowRight");
  await page.getByRole("slider", { name: /Margins/ }).press("ArrowRight");
  await page.getByRole("slider", { name: /Line spacing/ }).press("ArrowRight");
  await expect(page.frameLocator("iframe").locator("body")).toHaveCSS(
    "font-size",
    "20px",
  );
  await button(page, "Libra 2").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await store(page)).toEqual(saved);
  await page.getByRole("link", { name: "Read book" }).click();
  await expect(page).toHaveURL(/kepub-reader/);
  await expect(page.locator(".reader")).toHaveAttribute("data-paper", "Sepia");
  await expect(page.locator(".running")).toHaveText("Frost");
  await page.getByRole("link", { name: "Device Preview" }).click();
  await expect(page.locator(".preview-chapter")).toHaveText("Frost");
  await expect(button(page, "Libra 2")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Reset settings").click();
  await expect(page.frameLocator("iframe").locator("body")).toHaveCSS(
    "font-size",
    "19px",
  );
  await expect(page.frameLocator("iframe").locator("body")).toHaveCSS(
    "background-color",
    "rgb(255, 253, 247)",
  );
  await expect(page.locator(".preview")).toHaveAttribute("data-paper", "Paper");
});
test("sample cover and compact panels on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 790 });
  await page.goto(origin + "/ebook-preview/");
  await button(page, "Preview sample").click();
  await button(page, "Clara BW").click();
  await button(page, "Cover").click();
  await button(page, "Done").click();
  await expect(page.getByAltText("Cover of The Quiet Peak")).toHaveJSProperty(
    "naturalWidth",
    720,
  );
  await expect(page.locator(".glass")).toHaveCSS("filter", "grayscale(1)");
  await expect(page.locator(".preview")).toHaveCSS("filter", "none");
  await button(page, "Display").click();
  await page.getByRole("checkbox").uncheck();
  await page.keyboard.press("Escape");
  await expect(page.locator(".glass")).toHaveCSS("filter", "none");
  await button(page, "Return to book").click();
  await expect(page.frameLocator("iframe").getByRole("heading")).toBeVisible();
  for (const width of [320, 768, 1024, 1400]) {
    await page.setViewportSize({ width, height: 760 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
    await expect
      .poll(async () => {
        const b = await page.locator(".bounds").boundingBox(),
          s = await page.locator(".stage").boundingBox();
        return !!b && !!s && b.width <= s.width && b.height <= s.height;
      })
      .toBe(true);
  }
});
test("hostile chapters stay isolated, missing covers recover", async ({
  page,
}) => {
  const unsafe: string[] = [];
  page.on("request", (r) => {
    if (
      new URL(r.url()).origin !== origin ||
      r.postData() ||
      r.url().includes("blocked.epub")
    )
      unsafe.push(r.url());
  });
  await open(page, "blocked");
  await expect(
    page.frameLocator("iframe").locator("script,iframe,[onerror]"),
  ).toHaveCount(0);
  await button(page, "Cover").click();
  await expect(page.getByRole("img", { name: /Cover of/ })).toHaveJSProperty(
    "naturalWidth",
    1,
  );
  await button(page, "Return to book").click();
  expect(unsafe).toEqual([]);
  await open(page, "bare");
  await button(page, "Cover").click();
  await expect(page.getByText("No embedded cover")).toBeVisible();
  await button(page, "Return to book").click();
  await expect(button(page, "Next page")).toBeEnabled();
});

test("panels collapse without resizing the simulated screen", async ({
  page,
}) => {
  await open(page, "three");
  const width = (await page.locator(".stage").boundingBox())!.width;
  await button(page, "Device panel").click();
  await button(page, "Display panel").click();
  await expect(page.locator("#device-options")).toBeHidden();
  await expect(page.locator("#display-options")).toBeHidden();
  expect((await page.locator(".stage").boundingBox())!.width).toBeGreaterThan(
    width,
  );
  await expect(screen(page)).toHaveJSProperty("clientWidth", 536);
  await button(page, "Display panel").click();
  await button(page, "Device panel").click();
  await expect(page.locator("#device-options")).toBeVisible();
  await expect(page.locator("#display-options")).toBeVisible();
});
