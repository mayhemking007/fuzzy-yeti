import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { origin, serve, sample } from "./export";
test.beforeEach(serve);
const article = "/article-to-epub/";
test("Continue editing stays readable in light and dark themes", async ({
  page,
}) => {
  await page.goto(origin + article);
  await page.locator(".tiptap").fill("Keep this draft");
  await page.getByRole("button", { name: "Continue to editor" }).click();
  await page.getByLabel("Back to Article to EPUB").click();
  const resume = page.getByRole("button", { name: "Continue editing" });
  await expect(resume).toBeEnabled();
  const toggle = page.getByLabel("Dark theme");
  for (const dark of [false, true]) {
    if ((await toggle.getAttribute("aria-checked")) !== String(dark))
      await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", String(dark));
    const scan = await new AxeBuilder({ page })
      .include(".article-start .book-actions .primary")
      .withRules(["color-contrast"])
      .analyze();
    expect(scan.violations).toEqual([]);
    expect(scan.passes.map((rule) => rule.id)).toContain("color-contrast");
  }
});
test("Home and All Tools retain their own browser history", async ({
  page,
}) => {
  await expect(page.getByRole("button", { name: "Choose File" })).toBeEnabled();
  const sidebar = page.locator("aside");
  await sidebar.getByText("Article to EPUB").click();
  await expect(page).toHaveURL(origin + article);
  await page.goBack();
  await expect(page).toHaveURL(origin + "/");
  await sidebar.getByText("All Tools").click();
  await expect(page).toHaveURL(origin + "/tools/");
  await expect(
    page.getByRole("heading", { name: "All Tools", exact: true }),
  ).toBeVisible();
  await page
    .locator(".tool-card")
    .filter({ hasText: "Article to EPUB" })
    .click();
  await expect(page).toHaveURL(origin + article);
  await page.goBack();
  await expect(page).toHaveURL(origin + "/tools/");
});
test("article import, history, exit, sidebar resume and confirmed replacement", async ({
  page,
}) => {
  await page.goto(origin + article);
  const source = "https://example.org/private";
  await page.route("**/articles/extract", (r) =>
    r.fulfill({
      headers: { "Access-Control-Allow-Origin": origin },
      json: {
        success: true,
        data: {
          title: "Draft",
          author: "Ada",
          source,
          content: "<p>Keep this passage</p>",
        },
      },
    }),
  );
  await page.getByLabel("Source URL").fill(source);
  await page.getByRole("button", { name: "Import article" }).click();
  const desk = page.locator(".writing-desk");
  await expect(desk).toContainText("Keep this passage");
  await expect(page).toHaveURL(origin + article + "?view=editor");
  await page.goBack();
  await expect(page).toHaveURL(origin + article);
  await expect(page.getByText("Existing draft")).toBeVisible();
  await page.goForward();
  await expect(desk).toContainText("Keep this passage");
  await page.getByLabel("Back to Article to EPUB").click();
  await expect(page).toHaveURL(origin + article);
  const sidebar = page.locator("aside");
  await sidebar.getByText("All Tools").click();
  await expect(page).toHaveURL(origin + "/tools/");
  await sidebar.getByText("Article to EPUB").click();
  await expect(desk).toHaveCount(0);
  await page.getByText("Continue editing", { exact: true }).click();
  await expect(desk).toContainText("Keep this passage");
  await page.goBack();
  const start = page.getByText("Start new article", { exact: true });
  await start.click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.locator(".tiptap")).toContainText("Keep this passage");
  await start.click();
  await page.getByRole("button", { name: "Discard and start new" }).click();
  await expect(page.getByLabel("Source URL")).toHaveValue("");
  await expect(page.locator(".tiptap")).toHaveText("");
  await expect(start).toHaveCount(0);
});
test("mobile drawer switches tools without losing edits", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + "/edit-epub-metadata/");
  await expect(page.getByRole("button", { name: "Choose File" })).toBeEnabled();
  await page.getByLabel("Book file").setInputFiles({
    name: "private.epub",
    mimeType: "application/epub+zip",
    buffer: sample,
  });
  const title = page.locator(".editor").getByLabel("Title", { exact: true });
  await title.fill("Revised");
  for (const tool of ["Change Book Cover", "Edit Book Metadata"]) {
    await page.getByLabel("Open navigation").click();
    await page.locator(".drawer").getByText(tool).click();
    await expect(page.locator(".selected")).toContainText("Revised");
    await page.getByText("Resume " + tool, { exact: true }).click();
    await expect(page.locator(".editor")).toBeVisible();
  }
  await expect(title).toHaveValue("Revised");
  await page.reload();
  await expect(page).toHaveURL(origin + "/edit-epub-metadata/");
  await expect(page.locator(".drop")).toBeVisible();
});
test("missing editor and sample sessions recover to the tool", async ({
  page,
}) => {
  for (const [path, query] of [
    [article, "view=editor"],
    ["/epub-reader/", "view=reader&session=sample"],
  ]) {
    await page.goto(origin + path + "?" + query);
    await expect(page).toHaveURL(origin + path);
  }
});

test("sample history never substitutes the upload", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Choose File" })).toBeEnabled();
  await page.getByLabel("Book file").setInputFiles({
    name: "upload.epub",
    mimeType: "application/epub+zip",
    buffer: sample,
  });
  await expect(page.locator(".selected")).toContainText("upload.epub");
  await page.getByText("Try a sample book").click();
  await expect(page.locator(".reader")).toBeVisible();
  await page.getByLabel("Back to EPUB Reader").click();
  await expect(page.locator(".selected")).toContainText("upload.epub");
  await page.getByText("Resume sample").click();
  await expect(page).toHaveURL(
    origin + "/epub-reader/?view=reader&session=sample",
  );
  await page.goBack();
  await expect(page.locator(".selected")).toContainText("upload.epub");
  await page.goForward();
  await expect(page.locator(".reader")).toBeVisible();
  await page.goBack();
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(origin + "/");
  await page.goForward();
  await expect(page).toHaveURL(origin + "/epub-reader/");
  await expect(page.locator(".selected")).toContainText("upload.epub");
});
test("new book protects an unfinished shared article", async ({ page }) => {
  await page.goto(origin + article);
  await page.locator(".tiptap").fill("Manuscript in progress");
  await page.locator("aside").getByText("Create New EPUB").click();
  await page.getByRole("button", { name: "Start new book" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByText("Resume draft").click();
  await expect(page.locator(".writing-desk")).toContainText(
    "Manuscript in progress",
  );
});
