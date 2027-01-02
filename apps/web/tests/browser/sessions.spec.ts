import { test, expect, type Page } from "@playwright/test";
import { origin, sample, serve } from "./export";
test.beforeEach(serve);
const home = (page: Page) =>
  page.locator("aside").getByText("Home", { exact: true }).click();
async function selectBook(page: Page) {
  await page.getByLabel("Book file").setInputFiles({
    name: "original.epub",
    mimeType: "application/epub+zip",
    buffer: sample,
  });
  await expect(page.locator(".selected")).toContainText("original.epub");
}
test("sample reading and generated preview preserve the edited upload", async ({
  page,
}) => {
  await selectBook(page);
  await page.locator(".selected").getByText("Edit Book Metadata").click();
  await page
    .locator(".editor")
    .getByLabel("Title", { exact: true })
    .fill("My edition");
  await home(page);
  await page.getByText("Try a sample book").click();
  await expect(page.locator(".identity h2")).toHaveText("The Quiet Peak");
  await page.getByLabel("Back to EPUB Reader").click();
  const selected = page.locator(".selected");
  await expect(selected).toContainText("My edition");
  await expect(selected).toContainText("original.epub");
  await page.locator("aside").getByText("Create New EPUB").click();
  await page.getByRole("button", { name: "Start writing" }).click();
  await page.getByLabel("Title", { exact: true }).fill("New manuscript");
  await page.locator(".tiptap").fill("Only in the draft");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(
    page.frameLocator("iframe").getByText("Only in the draft"),
  ).toBeVisible();
  await page.getByLabel("Return to writing").click();
  await expect(page.locator(".tiptap")).toContainText("Only in the draft");
  await page.getByLabel("Back to Create New EPUB").click();
  await home(page);
  await expect(selected).toContainText("My edition");
  await page.reload();
  await expect(page.locator(".drop")).toBeVisible();
  await expect(selected).toHaveCount(0);
});
test("sample edits can be resumed and discarded independently of uploads", async ({
  page,
}) => {
  await page.goto(origin + "/edit-epub-metadata/");
  await page.getByText("Edit sample").click();
  const title = page.locator(".editor").getByLabel("Title", { exact: true });
  await title.fill("My sample");
  await home(page);
  await expect(page.locator(".drop")).toBeVisible();
  await selectBook(page);
  await page.getByText("Resume sample").click();
  await expect(title).toHaveValue("My sample");
  await home(page);
  const discard = page.getByRole("button", { name: "Discard sample edits" });
  await discard.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.mouse.click(4, 4);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(discard).toBeVisible();
  await discard.click();
  await page.getByLabel("Close dialog").click();
  await discard.click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(discard).toHaveCount(0);
  await expect(page.locator(".selected")).toContainText("original.epub");
  await page.getByText("Try a sample book").click();
  await expect(page.locator(".identity h2")).toHaveText("The Quiet Peak");
});
test("search and reader overlays dismiss on backdrop and restore focus", async ({
  page,
}) => {
  const search = page.getByRole("button", { name: "Search tools and pages" });
  await search.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.mouse.click(4, 4);
  await expect(search).toBeFocused();
  await page.getByText("Try a sample book").click();
  await page.getByLabel("Contents", { exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.mouse.click(4, 4);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a new tab and reload start without the active upload or manuscript", async ({
  page,
  context,
}) => {
  await selectBook(page);
  await page.locator("aside").getByText("Create New EPUB").click();
  await page.getByRole("button", { name: "Start writing" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Private draft");
  await page.locator(".creator .tiptap").fill("Temporary manuscript");
  const second = await context.newPage();
  try {
    await serve({ page: second });
    await expect(second.locator(".drop")).toBeVisible();
    await second.goto(page.url());
    await expect(
      second.getByRole("button", { name: "Start writing" }),
    ).toBeVisible();
    await expect(page.getByLabel("Title", { exact: true })).toHaveValue(
      "Private draft",
    );
  } finally {
    await second.close();
  }
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Start writing" }),
  ).toBeVisible();
  await home(page);
  await expect(page.locator(".drop")).toBeVisible();
  await expect(page.locator(".selected")).toHaveCount(0);
});
