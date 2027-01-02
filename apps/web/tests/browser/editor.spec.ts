import { test, expect, type Page, type Request } from "@playwright/test";
import { returnFromView, openView, serve, origin } from "./export";
import { fixture } from "./fixture";
import { openBook } from "@fuzzy-yeti/epub-core";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
test.beforeEach(serve);
const signal = new AbortController().signal;
const decode = (bytes?: Uint8Array) => new TextDecoder().decode(bytes);
const editor = (p: Page) => p.locator(".editor");
async function selectBook(
  page: Page,
  file: string | Awaited<ReturnType<typeof fixture>>,
) {
  // The export contains the hidden input before React attaches its change handler.
  await expect(page.getByRole("button", { name: "Choose File" })).toBeEnabled();
  await page.getByLabel("Book file").setInputFiles(file);
}
async function download(p: Page) {
  const pending = p.waitForEvent("download", { timeout: 10000 });
  await editor(p).getByText("Export copy").click();
  const out = await pending;
  const path = await out.path();
  const name = out.suggestedFilename();
  const bytes = readFileSync(path);
  const book = await openBook(new File([new Uint8Array(bytes)], name), signal);
  return { out, name, book, bytes };
}
for (const kind of ["EPUB2", "EPUB3", "KEPUB"])
  test(
    kind + " edits export and reopen",
    async ({ page, browserName }, info) => {
      test.setTimeout(60000);
      const two = kind === "EPUB2",
        kobo = kind === "KEPUB";
      await page.goto(origin + "/edit-epub-metadata/");
      const outside: string[] = [];
      const reloads: string[] = [];
      const trackReloads = (r: Request) => {
        if (r.isNavigationRequest() && r.frame() === page.mainFrame())
          reloads.push(r.url());
      };
      page.on("request", trackReloads);
      page.on("request", (r) => {
        if (
          new URL(r.url()).origin !== origin ||
          !["HEAD", "GET"].includes(r.method()) ||
          r.postDataBuffer() ||
          /Leaves|Light|M\.\+?Tree|Forest|trees\.epub/.test(r.url())
        )
          outside.push(r.method() + " " + r.url());
      });
      const source = await fixture(two, false, kobo);
      await selectBook(page, source);
      const e = editor(page);
      await expect(e.getByRole("region", { name: "Live preview" })).toHaveCSS(
        "position",
        "static",
      );
      await e.getByLabel("Title", { exact: true }).fill("Leaves & Light");
      await e.getByLabel("Author").fill("M. Tree");
      await e.getByLabel("Language code").fill("fr-CA");
      await e.getByLabel("Description").fill("A <story>");
      await e.getByText("Change Book Cover").click();
      const original = await openBook(
        new File([new Uint8Array(source.buffer)], source.name),
        signal,
      );
      await e.getByLabel("Cover file").setInputFiles({
        name: "tree.jpg",
        mimeType: "image/jpeg",
        buffer: Buffer.from(original.files.get("O/a.jpg")!),
      });
      await expect(e.getByText("Checking image…")).toHaveCount(0);
      await e.getByText("Manage Book Chapters").click();
      await e.getByLabel("Chapter 1", { exact: true }).fill("Pines");
      await e.getByLabel("Move chapter 3 up").click();
      await e.getByLabel("Remove chapter 3").click();
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Continue" })
        .click();
      const { out, name, book, bytes } = await download(page);
      expect(name).toBe(
        "Leaves & Light - Edited" + (kobo ? ".kepub.epub" : ".epub"),
      );
      expect(book.title).toBe("Leaves & Light");
      expect(book.author).toBe("M. Tree");
      expect(book.language).toBe("fr-CA");
      expect(book.cover).toBe("O/fy-cover.jpg");
      expect(book.files.get("O/a.jpg")).toEqual(original.files.get("O/a.jpg"));
      expect(book.files.has("O/Oak.xhtml")).toBe(false);
      expect(book.toc.map((c) => c.label)).toEqual(["Pines", "Ash"]);
      expect(book.sections.map((c) => c.title)).toEqual(["Pines", "Ash"]);
      expect(decode(book.files.get("O/package.opf"))).toContain("CC0");
      expect(decode(book.files.get("O/package.opf"))).toContain("A &lt;story");
      if (kobo)
        expect(decode(book.files.get("O/Pine.xhtml"))).toContain("kobo.1.1");
      if (process.env.EPUBCHECK_JAR && browserName === "chromium") {
        const path = info.outputPath(kind + ".epub");
        await out.saveAs(path);
        execFileSync("java", ["-jar", process.env.EPUBCHECK_JAR, path], {
          stdio: "inherit",
        });
      }
      const preview = await openView(page, e.getByText("Device Preview"));
      await expect(
        preview.frameLocator("iframe").getByText("Pines"),
      ).toBeVisible();
      await returnFromView(preview, "Return to edits");
      await expect(e.getByLabel("Chapter 1", { exact: true })).toHaveValue(
        "Pines",
      );
      await e.getByText("Edit Book Metadata").click();
      await expect(
        editor(page).getByLabel("Title", { exact: true }),
      ).toHaveValue("Leaves & Light");
      expect(reloads).toEqual([]);
      page.off("request", trackReloads);
      await page.goto(origin + "/epub-reader/");
      await selectBook(page, {
        name,
        mimeType: source.mimeType,
        buffer: bytes,
      });
      await expect(page.locator(".reader")).toBeVisible();
      await expect(
        page.frameLocator("iframe").getByText("Pines"),
      ).toBeVisible();
      expect(outside).toEqual([]);
    },
  );
test("mobile undo, reset, cover removal and last chapter", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 750 });
  await page.goto(origin + "/edit-epub-metadata/");
  await page.getByText("Edit sample").click();
  const e = editor(page),
    title = e.getByLabel("Title", { exact: true });
  await title.fill("New name");
  await e.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(title).toHaveValue("The Quiet Peak");
  await title.fill("Unsaved");
  await e.getByText("Reset").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Continue" })
    .click();
  await expect(title).toHaveValue("The Quiet Peak");
  await e.getByText("Change Book Cover").click();
  await e.getByLabel("Cover file").setInputFiles({
    name: "bad.png",
    mimeType: "image/png",
    buffer: Buffer.from("fake"),
  });
  await expect(e.getByRole("alert")).toContainText("JPEG");
  await e.getByText("Remove cover").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Continue" })
    .click();
  await e.getByText("Manage Book Chapters").click();
  await expect(e.getByLabel("Remove chapter 1")).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await expect(e.getByRole("region", { name: "Live preview" })).toBeVisible();
  const { book } = await download(page);
  expect(book.cover).toBeUndefined();
  expect(book.files.has("cover.jpg")).toBe(false);
});
test("refuses unsafe deletion and ambiguous reordering", async ({ page }) => {
  await page.goto(origin + "/manage-epub-chapters/");
  await selectBook(page, await fixture(false, true));
  const e = editor(page);
  await e.getByLabel("Remove chapter 2").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Continue" })
    .click();
  await e.getByText("Export copy").click();
  await expect(e.getByRole("alert")).toContainText("links to this chapter");
  await e.getByRole("button", { name: "Undo", exact: true }).click();
  await page.goto(origin + "/manage-epub-chapters/");
  await selectBook(page, "apps/web/tests/fixtures/three.epub");
  await expect(e.getByLabel("Move chapter 1 down")).toBeDisabled();
});
test("unsaved edits survive a cancelled replacement and local validation errors", async ({
  page,
}) => {
  await page.goto(origin + "/edit-epub-metadata/");
  await selectBook(page, "apps/web/public/the-quiet-peak.epub");
  const e = editor(page);
  await e.getByLabel("Language code").fill("invalid code");
  await expect(e.getByRole("alert")).toContainText("language");
  await expect(e.getByText("Export copy")).toBeDisabled();
  await e.getByLabel("Language code").fill("en");
  await e.getByLabel("Title", { exact: true }).fill("New story");
  const reader = await openView(page, e.getByText("Read book"));
  await expect(reader.locator(".identity h2")).toHaveText("New story");
  await returnFromView(reader, "Return to edits");
  await page.locator("aside").getByText("Home", { exact: true }).click();
  await page.getByText("Replace Book").click();
  await expect(page.getByRole("dialog")).toContainText("unsaved");
  await page.keyboard.press("Escape");
  await expect(page.locator(".selected")).toContainText("New story");
  await page.getByText("Remove Book").click();
  await expect(page.getByRole("dialog")).toContainText("unsaved");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.locator(".selected")).toContainText("New story");
});
