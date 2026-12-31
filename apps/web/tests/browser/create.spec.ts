import { test, expect, type Page, type TestInfo } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { openBook } from "@fuzzy-yeti/epub-core";
import { serve, origin, sample } from "./export";
test.beforeEach(serve);
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const field = (p: Page, name: string) => p.getByLabel(name, { exact: true });
const writing = (p: Page) => p.locator(".creator .tiptap");
async function download(
  page: Page,
  info: TestInfo,
  name: string,
  converted = false,
) {
  const pending = page.waitForEvent("download", { timeout: 12000 });
  if (converted) await page.getByText("Download KEPUB").click();
  else await button(page, "Export EPUB").click();
  const out = await pending;
  expect(out.suggestedFilename()).toBe(name);
  const path = info.outputPath(name);
  await out.saveAs(path);
  if (process.env.EPUBCHECK_JAR && info.project.use.browserName === "chromium")
    execFileSync("java", ["-jar", process.env.EPUBCHECK_JAR, path], {
      stdio: "inherit",
    });
  return openBook(
    new File([new Uint8Array(readFileSync(path))], name),
    new AbortController().signal,
  );
}
test("write chapters, generate a cover, export and preview", async ({
  page,
}, info) => {
  test.setTimeout(60000);
  await page.goto(origin + "/text-to-epub/");
  await button(page, "Start writing").click();
  await field(page, "Title").fill("Winter & Spring");
  await field(page, "Author").fill("A. Tree");
  await field(page, "Chapter title").fill("First");
  await expect(page.locator('.writing-scroll img[src*="/brand/"]')).toHaveCount(
    0,
  );
  await writing(page).fill("Opening passage");

  await button(page, "Generate cover").click();

  const designer = page.getByRole("dialog", { name: "Design your cover" });
  const imprint = designer.getByLabel("Include Fuzzy Yeti imprint");
  await expect(imprint).toBeChecked();
  await designer.getByLabel("Cover title").fill("A long winter ".repeat(12));
  await designer.getByLabel("Cover author").fill("Alexandra Green ".repeat(12));
  for (const template of [
    "Classic Library",
    "Mountain Tales",
    "Minimalist",
    "Midnight Edition",
  ]) {
    await designer.getByLabel("Template").selectOption(template);
    await expect(
      designer.getByAltText("Generated cover preview"),
    ).toHaveJSProperty("naturalWidth", 1200);
  }
  // Compare rendered artwork, not object URLs, which change on every render.
  const imprintArea = () =>
    designer
      .getByAltText("Generated cover preview")
      .evaluate((img: HTMLImageElement) => {
        const canvas = document.createElement("canvas");
        canvas.width = 360;
        canvas.height = 90;
        canvas
          .getContext("2d")!
          .drawImage(img, 450, 1600, 360, 90, 0, 0, 360, 90);
        return canvas.toDataURL();
      });
  const branded = await imprintArea();
  await imprint.uncheck();
  await expect(imprint).not.toBeChecked();
  await expect(
    designer.getByAltText("Generated cover preview"),
  ).toHaveJSProperty("naturalWidth", 1200);
  expect(await imprintArea()).not.toBe(branded);
  const preview = page.waitForEvent("download");
  await designer.getByRole("link", { name: "Download cover" }).click();
  const bytes = readFileSync(await (await preview).path());
  await button(page, "Apply cover").click();
  await button(page, "Preview cover").click();
  await expect(page.getByText("1200 × 1800 px")).toBeVisible();
  await page.keyboard.press("Escape");

  await expect(page.getByAltText("Draft cover")).toBeVisible();
  await button(page, "Add chapter").click();
  await writing(page).fill("Second passage");
  const book = await download(page, info, "Winter & Spring.epub");
  expect(
    new TextDecoder().decode(book.files.get("EPUB/ch1.xhtml")),
  ).not.toMatch(/<img|yeti-writer/);
  expect(book.toc.map((e) => e.label)).toEqual(["First", "Chapter 2"]);
  expect(book.cover).toBeTruthy();
  expect(Buffer.from(book.files.get(book.cover!)!).equals(bytes)).toBe(true);
  await button(page, "Preview").click();
  await expect(
    page.frameLocator("iframe").getByText("Opening passage"),
  ).toBeVisible();
  await page.getByLabel("Return to writing").click();
  await expect(writing(page)).toContainText("Second passage");
  await button(page, "Convert to KEPUB").click();
  await page
    .locator(".convert-actions")
    .getByRole("button", { name: "Convert to KEPUB" })
    .click();
  await expect(page.getByText("Download KEPUB")).toBeVisible();
  const converted = await download(
    page,
    info,
    "Winter & Spring.kepub.epub",
    true,
  );
  expect(converted.author).toBe("A. Tree");
});
async function paste(page: Page, html: string) {
  await writing(page).focus();
  await writing(page).evaluate((node, html) => {
    const data = new DataTransfer();
    data.setData("text/html", html);
    const event = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: data });
    node.dispatchEvent(event);
  }, html);
}
const rich =
  '<h2>Field notes</h2><p>A <strong>strong</strong> <em>wind</em> and <u>rain</u>. <a href="https://example.org/note">Link</a></p><blockquote>Storm</blockquote><ol><li>One</li></ol><ul><li>Two</li></ul><table><tr><th>Place</th></tr><tr><td>Alps</td></tr></table><pre><code>x &lt; y</code></pre><script>alert(1)</script><img src="https://example.org/track" width="1"><nav>Ad</nav>';
test("independent rich paste, offline formatting and privacy", async ({
  page,
}, info) => {
  test.setTimeout(45000);
  const sent: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" || new URL(r.url()).hostname === "example.org")
      sent.push(r.url());
  });
  await page.goto(origin + "/article-to-epub/");
  await expect(field(page, "Source URL")).toBeVisible();
  await paste(page, rich);
  await button(page, "Continue to editor").click();
  await field(page, "Title").fill("Diary");
  await expect(writing(page)).toContainText("Field notes");

  const output = await download(page, info, "Diary.epub");
  const xhtml = new TextDecoder().decode(output.files.get("EPUB/ch1.xhtml"));
  for (const tag of [
    "strong",
    "em",
    "u",
    "blockquote",
    "ol",
    "ul",
    "table",
    "pre",
    "code",
    "h2",
  ])
    expect(xhtml).toContain("<" + tag + ">");
  expect(xhtml).not.toMatch(/<script|<nav|track/);
  expect(sent).toEqual([]);
});
test("failed URL preserves draft and URL for manual recovery", async ({
  page,
}, info) => {
  test.setTimeout(45000);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(origin + "/article-to-epub/");
  const source = "https://example.org/essay";
  await page.route("**/articles/extract", async (r) => {
    expect(r.request().postDataJSON()).toEqual({ url: source });
    await r.fulfill({
      status: 422,
      headers: { "Access-Control-Allow-Origin": origin },
      json: {
        success: false,
        error: { message: "No readable article was found." },
      },
    });
  });
  await field(page, "Source URL").fill(source);

  await writing(page).fill("Keep my draft");
  await button(page, "Import article").click();
  await expect(page.locator(".creator [role=alert]")).toContainText("Paste");
  await expect(field(page, "Source URL")).toHaveValue(source);
  await expect(writing(page)).toContainText("Keep my draft");
  await writing(page).press("End");
  await paste(page, "<p>Recovered content</p>");
  await button(page, "Continue to editor").click();
  await button(page, "Book details").click();
  await field(page, "Title").fill("Recovery");
  await button(page, "Close panel").click();
  const book = await download(page, info, "Recovery.epub");
  const html = new TextDecoder().decode(book.files.get("EPUB/ch1.xhtml"));
  expect(html).toContain("Recovered content");
  expect(html).toContain(source);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});
test("URL import requires replacement confirmation and image consent", async ({
  page,
}, info) => {
  test.setTimeout(45000);
  const source = "https://example.org/essay",
    remote = "https://example.org/mountain.png";
  let images = 0;
  const unwanted: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("example.org")) unwanted.push(r.url());
  });
  await page.route("**/articles/extract", (r) =>
    r.fulfill({
      headers: { "Access-Control-Allow-Origin": origin },
      json: {
        success: true,
        data: {
          title: "Mountains",
          author: "Ada",
          source,
          content:
            '<p>A long walk</p><figure><img src="' +
            remote +
            '" alt="peak"><figcaption>View</figcaption></figure>',
        },
      },
    }),
  );
  const img = await openBook(
    new File(
      [new Uint8Array(readFileSync("apps/web/tests/fixtures/three.epub"))],
      "image.epub",
    ),
    new AbortController().signal,
  );
  await page.route("**/articles/image", (r) => {
    images++;
    expect(r.request().postDataJSON()).toEqual({ url: remote });
    return r.fulfill({
      headers: { "Access-Control-Allow-Origin": origin },
      contentType: "image/png",
      body: Buffer.from(img.files.get("Press/dot.png")!),
    });
  });
  await page.goto(origin + "/article-to-epub/");
  await field(page, "Source URL").fill(source);
  await writing(page).fill("My text");
  await button(page, "Import article").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cancel" })
    .click();
  await expect(button(page, "Import article")).toBeEnabled();
  await expect(writing(page)).toContainText("My text");
  await button(page, "Import article").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Continue" })
    .click();
  await expect(page.locator(".writing-desk")).toContainText("A long walk");
  await expect(page.getByText(/Article imported\./)).toBeVisible();
  await page.goBack();
  await expect(page.getByText("Continue editing")).toBeVisible();
  await expect(
    page.getByText(/Importing will ask|Article imported\./),
  ).toHaveCount(0);
  await button(page, "Continue editing").click();
  await expect(page.locator(".writing-desk")).toContainText("A long walk");
  await expect(page.getByText(/Article imported\./)).toHaveCount(0);

  await expect(field(page, "Author")).toHaveValue("Ada");
  await button(page, "Export EPUB").click();
  await expect(page.locator(".creator [role=alert]")).toContainText(
    "missing images",
  );
  expect(images).toBe(0);
  await button(page, "Retrieve image").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Continue" })
    .click();
  await expect(writing(page).locator("img")).toHaveCount(1);
  const book = await download(page, info, "Mountains.epub");
  expect(book.files.has("EPUB/images/img1.png")).toBe(true);
  const html = new TextDecoder().decode(book.files.get("EPUB/ch1.xhtml"));
  expect(html).toContain("<figcaption>View</figcaption>");
  expect(html).not.toContain(remote);
  expect(images).toBe(1);
  expect(unwanted).toEqual([]);
});
test("keyboard paste preserves supplied HTML or uses clipboard text", async ({
  page,
}) => {
  await page.goto(origin + "/text-to-epub/");
  await button(page, "Start writing").click();
  await writing(page).waitFor();
  await page.evaluate(() => {
    document.addEventListener(
      "paste",
      (event) => {
        document.body.dataset.hasHtml = String(
          Boolean(event.clipboardData?.getData("text/html")),
        );
      },
      { capture: true, once: true },
    );
    const paragraph = document.createElement("p");
    paragraph.innerHTML = "A <strong>real clipboard</strong> passage";
    document.body.append(paragraph);
    const range = document.createRange();
    range.selectNodeContents(paragraph);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
  });
  await page.keyboard.press("ControlOrMeta+c");
  await writing(page).click();
  await page.keyboard.press("ControlOrMeta+v");
  await expect(writing(page)).toContainText("A real clipboard passage");
  if ((await page.locator("body").getAttribute("data-has-html")) === "true")
    await expect(writing(page).locator("strong")).toHaveText("real clipboard");
});
test("paste image bytes, undo, redo, and omit an unresolved image", async ({
  page,
}) => {
  await page.goto(origin + "/text-to-epub/");
  await button(page, "Start writing").click();
  await writing(page).focus();
  await writing(page).evaluate(async (node) => {
    const canvas = document.createElement("canvas");
    canvas.width = 40;
    canvas.height = 40;
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done));
    const data = new DataTransfer();
    data.items.add(new File([blob!], "drawing.png", { type: "image/png" }));
    const event = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: data });
    node.dispatchEvent(event);
  });
  await expect(writing(page).locator("img")).toHaveCount(1);
  await field(page, "Caption").fill("Morning");
  await button(page, "Undo").click();
  await expect(field(page, "Caption")).toHaveValue("");
  await button(page, "Redo").click();
  await expect(field(page, "Caption")).toHaveValue("Morning");
  await paste(page, '<p>Notes</p><img src="file:///missing.png">');
  await expect(page.getByText(/Not embedded/)).toBeVisible();
  await button(page, "Omit image").last().click();
  await expect(page.getByText(/Not embedded/)).toHaveCount(0);
});
test("a draft survives navigation and cancelled clearing, and edits invalidate the generated copy", async ({
  page,
}) => {
  await page.goto(origin + "/text-to-epub/");
  await button(page, "Start writing").click();
  await field(page, "Title").fill("Keep this");
  await writing(page).fill("Before");
  await page.getByLabel("Back to Create New EPUB").click();
  await page.getByLabel("Open settings").click();
  await page
    .getByRole("button", { name: "Clear all Fuzzy Yeti local data" })
    .click();
  await expect(page.getByRole("dialog")).toContainText("unsaved work");
  await page.keyboard.press("Escape");
  await page.locator("aside").getByText("Create New EPUB").click();
  await page.getByRole("button", { name: "Resume draft" }).click();
  await button(page, "Preview").click();
  await expect(page.frameLocator("iframe").getByText("Before")).toBeVisible();
  await page.getByLabel("Return to writing").click();
  await writing(page).fill("After");
  await button(page, "Preview").click();
  await expect(page.frameLocator("iframe").getByText("After")).toBeVisible();
});

test("long chapters scroll independently and mobile panels preserve writing", async ({
  page,
}) => {
  await page.goto(origin + "/article-to-epub/");
  await paste(page, "<p>Long paragraph</p>".repeat(150));
  await button(page, "Continue to editor").click();
  const region = page.locator(".writing-desk .writing-scroll");
  await expect(region.locator(".tiptap p")).toHaveCount(150);
  await region.evaluate((node) => (node.scrollTop = node.scrollHeight));
  expect(await region.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
  await expect(page.locator(".formatbar")).toBeInViewport();
  await expect(button(page, "Export EPUB")).toBeInViewport();
  await button(page, "Chapters").click();
  await expect(button(page, "Add chapter")).toBeHidden();
  await page.setViewportSize({ width: 360, height: 740 });
  await button(page, "Book details").click();
  await field(page, "Title").fill("A long story");
  await page.keyboard.press("Escape");
  await expect(writing(page)).toContainText("Long paragraph");
  await expect(button(page, "Export EPUB")).toBeInViewport();
});

test("chapter changes and uploaded cover bytes survive export without branding", async ({
  page,
}, info) => {
  test.setTimeout(60000);
  const original = await openBook(
    new File([new Uint8Array(sample)], "source.epub"),
    new AbortController().signal,
  );
  const artwork = Buffer.from(original.files.get(original.cover!)!);
  await page.goto(origin + "/text-to-epub/");
  await button(page, "Start writing").click();
  await field(page, "Title").fill("Field notes");
  await field(page, "Author").fill("Test writer");
  await field(page, "Chapter title").fill("Summit");
  await writing(page).fill("Final ascent");
  await button(page, "Add chapter").click();
  await field(page, "Chapter title").fill("Valley");
  await writing(page).fill("First steps");
  await button(page, "Move chapter up").click();
  await expect(page.locator(".chapter-choice")).toHaveText([
    "1. Valley",
    "2. Summit",
  ]);
  await button(page, "Add chapter").click();
  await button(page, "Remove chapter").click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".chapter-choice")).toHaveCount(3);
  await button(page, "Remove chapter").click();
  await button(page, "Continue").click();
  await expect(page.locator(".chapter-choice")).toHaveCount(2);
  await field(page, "Custom cover").setInputFiles({
    name: "original.jpg",
    mimeType: "image/jpeg",
    buffer: artwork,
  });
  const preview = button(page, "Preview cover"),
    dialog = page.getByRole("dialog", { name: "Cover preview" });
  for (const dismiss of ["close", "outside", "escape"]) {
    await preview.click();
    await expect(dialog).toBeVisible();
    if (dismiss === "close") await button(page, "Close cover preview").click();
    else if (dismiss === "outside") await page.mouse.click(2, 2);
    else await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
  const book = await download(page, info, "Field notes.epub");
  expect(book.author).toBe("Test writer");
  expect(book.toc.map((entry) => entry.label)).toEqual(["Valley", "Summit"]);
  expect(Buffer.from(book.files.get(book.cover!)!).equals(artwork)).toBe(true);
});
