import { test, expect } from "@playwright/test";
import { origin, serve, sample } from "./export";
test.beforeEach(serve);
test("palette, history, settings, keyboard and filtered catalogue", async ({
  page,
}) => {
  const trigger = page.getByRole("button", { name: "Search tools" }),
    query = page.getByRole("combobox", { name: "Find a tool" });
  await trigger.click();
  await expect(query).toBeFocused();
  await query.fill("abcxyz");
  await expect(page.getByText(/No tools found/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  expect(
    await page.evaluate(() => localStorage.getItem("fy-search")),
  ).toBeNull();
  await page.keyboard.press("Control+k");
  await query.fill("Kobo");
  await expect(page.getByRole("option")).toHaveCount(3);
  await query.press("ArrowDown");
  await query.press("ArrowUp");
  await query.press("Enter");
  await expect(page).toHaveURL(/kepub-reader/);
  await page.reload();
  await trigger.click();
  await expect(page.getByRole("button", { name: "Remove Kobo" })).toBeVisible();
  await query.fill("kobo");
  await query.press("Enter");
  await trigger.click();
  await expect(page.locator(".chip")).toHaveCount(1);
  await page.getByRole("button", { name: "Remove kobo", exact: true }).click();
  await expect(page.locator(".chip")).toHaveCount(0);
  await query.fill("write");
  await query.press("Enter");
  await expect(page).toHaveURL(/text-to-epub/);
  await page.getByLabel("Open settings").click();
  await page.getByRole("button", { name: "Clear search history" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Clear search history" })
    .click();
  await trigger.click();
  await expect(page.locator(".chip")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.locator("aside").getByText("Home", { exact: true }).click();
  await page
    .locator(".tool-card")
    .filter({ hasText: "Edit Your Book" })
    .click();
  await expect(page.locator(".tool-card")).toHaveCount(3);
  await page
    .getByRole("button", { name: "Convert", exact: true })
    .last()
    .click();
  await expect(page.locator(".tool-card")).toHaveCount(1);
  await page.getByRole("button", { name: "All Tools" }).click();
  await expect(page.locator(".tool-card")).toHaveCount(9);
});
test("replacement commits only after validation", async ({ page }) => {
  const input = page.getByLabel("Book file");
  await input.setInputFiles({
    name: "original.epub",
    mimeType: "application/epub+zip",
    buffer: sample,
  });
  const selected = page.locator(".selected");
  await expect(selected).toContainText("The Quiet Peak");
  await expect(selected.getByAltText("Book cover")).toBeVisible();
  const picker = page.waitForEvent("filechooser");
  await page.getByText("Replace Book").click();
  await (await picker).setFiles([]);
  await expect(selected).toContainText("original.epub");
  await input.setInputFiles("apps/web/tests/fixtures/broken.epub");
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "Could not read",
  );
  await expect(selected).toContainText("original.epub");
  const replacement = page.waitForEvent("filechooser");
  await page.getByText("Replace Book").click();
  await (await replacement).setFiles("apps/web/tests/fixtures/kobo.kepub.epub");
  await expect(selected).toContainText("kobo.kepub.epub");
  await expect(selected).not.toContainText("EPUB to KEPUB");
  await page.getByText("Remove Book").click();
  await expect(page.locator(".drop")).toBeVisible();
});
test("system theme and independent reader settings, scoped resets", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(origin + "/settings/");
  await page.getByRole("button", { name: "System", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("switch").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByLabel("Reading theme").selectOption("Sepia");
  await page.evaluate(() => {
    localStorage.setItem("other", "safe");
    localStorage.setItem("fy-reader:test", "{}");
  });
  await page.reload();
  await expect(page.getByLabel("Reading theme")).toHaveValue("Sepia");
  await page
    .getByRole("button", { name: "Clear saved reading progress" })
    .click();
  await page
    .getByRole("dialog")
    .getByText("Clear saved reading progress", { exact: true })
    .last()
    .click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("fy-reader:test")))
    .toBeNull();
  await expect(page.getByLabel("Reading theme")).toHaveValue("Sepia");
  await page
    .getByRole("button", { name: "Clear all Fuzzy Yeti local data" })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Clear all Fuzzy Yeti local data" })
    .click();
  await expect(page.getByLabel("Reading theme")).toHaveValue("Paper");
  expect(await page.evaluate(() => localStorage.getItem("other"))).toBe("safe");
});
test("navigation state survives reload", async ({ page }) => {
  const nav = page.locator("aside");
  await nav.getByRole("button", { name: "Read", exact: true }).click();
  await page.reload();
  await expect(
    nav.getByRole("button", { name: "Read", exact: true }),
  ).toHaveAttribute("aria-expanded", "false");
  await nav.getByLabel("Collapse navigation").click();
  await page.reload();
  await expect(nav.getByLabel("Expand navigation")).toBeVisible();
  await nav.getByLabel("Device Preview").focus();
  await expect(page.getByRole("tooltip")).toHaveText("Device Preview");
  await page.keyboard.press("Enter");
  await expect(nav.getByLabel("Device Preview")).toHaveAttribute(
    "aria-current",
    "page",
  );
});
