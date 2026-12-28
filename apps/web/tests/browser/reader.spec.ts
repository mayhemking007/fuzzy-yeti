import { test, expect, type Page } from "@playwright/test";
import { serve, origin } from "./export";
test.beforeEach(serve);
test("malformed books fail safely and allow recovery", async ({ page }) => {
  await page.goto(origin + "/kepub-reader/");
  await page
    .getByLabel("Book file")
    .setInputFiles("apps/web/tests/fixtures/broken.epub");
  await expect(page.locator("main [role=alert]")).toContainText(
    "Could not read",
  );
  await expect(page.locator("iframe")).toHaveCount(0);

  await page.getByText("Read sample").click();
  await expect(
    frame(page).getByRole("heading", { name: "The Quiet Peak" }),
  ).toBeVisible();
});
test("keyboard page position survives reopening with a smaller viewport", async ({
  page,
}) => {
  await open(page, "three");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".progress")).toContainText("Page 2 of");
  await page.goto(origin);
  await page.setViewportSize({ width: 390, height: 750 });
  await open(page, "three");
  await expect(page.getByLabel("Previous page")).toBeEnabled();
  await expect(frame(page).getByText("First snow")).not.toBeInViewport();
});
const frame = (page: Page) => page.frameLocator("iframe");
async function open(page: Page, name: string) {
  await page
    .getByLabel("Book file")
    .setInputFiles("apps/web/tests/fixtures/" + name + ".epub");
  await page.getByText("Read Book").click();
  await expect(frame(page).getByText("First snow")).toBeVisible();
}
test("sample opens locally and leaves focus mode", async ({ page }) => {
  await page.goto(origin + "/epub-reader/");
  await page.getByText("Read sample").click();
  await expect(
    frame(page).getByRole("heading", { name: "The Quiet Peak" }),
  ).toBeVisible();
  await page.getByLabel("Distraction-free mode", { exact: true }).click();
  await expect(page.getByLabel("Exit distraction-free mode")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Contents", { exact: true })).toBeVisible();
});
test("page turns, nested contents, reading settings and resume", async ({
  page,
}) => {
  await open(page, "three");
  await page.getByLabel("Next page").click();
  await expect(page.locator(".progress")).toContainText("Page 2 of");
  await page.getByLabel("Contents", { exact: true }).click();
  await page.getByText("Hill", { exact: true }).click();
  await expect(frame(page).locator("#hill")).toHaveCount(0);
  await expect(frame(page).getByText(/^Letter 43\./)).toBeInViewport();
  await page.getByLabel("Next chapter").click();
  await expect(
    frame(page).getByText("The reply", { exact: true }),
  ).toBeInViewport();
  await page
    .getByRole("button", { name: "Reading settings", exact: true })
    .click();
  await page.getByText("Sepia").click();
  await page.getByLabel("Typeface").selectOption("Publisher");
  await page.getByLabel("Font size").press("ArrowRight");
  await page.getByText("Scroll", { exact: true }).click();
  await page.getByLabel("Close settings").click();
  await expect(page.locator(".reader")).toHaveAttribute("data-paper", "Sepia");
  await expect(frame(page).locator("body")).toHaveCSS("font-size", "20px");
  await expect(
    frame(page).getByText("The reply", { exact: true }),
  ).toBeInViewport();
  await page.goto(origin);
  await open(page, "three");
  await expect(page.locator(".progress")).toContainText("Chapter");
  await expect(
    frame(page).getByText("The reply", { exact: true }),
  ).toBeInViewport();
  await page.getByLabel("Back to workshop").click();
  await page.getByLabel("Open settings").click();
  await page
    .getByRole("button", { name: "Clear all Fuzzy Yeti local data" })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Clear all Fuzzy Yeti local data" })
    .click();
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).filter((k) => k.startsWith("fy-")),
    ),
  ).toEqual([]);
});
for (const name of ["two", "kobo.kepub", "blocked"])
  test("isolated mobile reading " + name, async ({ page }) => {
    const unsafe: string[] = [];
    page.on("request", (r) => {
      if (
        ![origin, "null"].includes(new URL(r.url()).origin) ||
        r.postData() ||
        r.url().includes(name + ".epub")
      )
        unsafe.push(r.url());
    });
    await page.setViewportSize({ width: 375, height: 720 });
    await open(page, name);
    await expect(
      frame(page).locator("script,style:not(head style),iframe,[onerror]"),
    ).toHaveCount(0);
    expect(await page.evaluate(() => "__bookScript" in window)).toBe(false);
    await expect(frame(page).getByAltText("Snowflake")).toHaveJSProperty(
      "naturalWidth",
      1,
    );
    await frame(page).getByText("Read the reply").click();
    await expect(
      frame(page).getByText("The reply", { exact: true }),
    ).toBeInViewport();
    await page.getByLabel("Previous chapter").click();
    await expect(frame(page).getByText("First snow")).toBeInViewport();
    expect(unsafe).toEqual([]);
  });
