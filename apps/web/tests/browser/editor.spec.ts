import { test, expect, type Page } from "@playwright/test";
import { serve, origin, sample } from "./export";
import { pack } from "../../../../packages/epub-core/src/write";
import { openBook } from "@fuzzy-yeti/epub-core";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
test.beforeEach(serve);
const signal = new AbortController().signal;
const decode = (bytes?: Uint8Array) => new TextDecoder().decode(bytes);
async function fixture(two: boolean, linked = false, kobo = false) {
  const id = "urn:uuid:bca63796-6637-4739-b68c-56ea4becf59d";
  const files = new Map<string, Uint8Array<ArrayBuffer>>();
  function add(path: string, body: string) {
    files.set(path, new TextEncoder().encode(body));
  }
  add("mimetype", "application/epub+zip");
  add(
    "META-INF/container.xml",
    '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="O/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
  );
  const names = ["Pine", "Oak", "Ash"];
  const page = (title: string, body: string) =>
    '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="en"><head><title>' +
    title +
    "</title></head><body>" +
    body +
    "</body></html>";
  const nav = two ? "nav.ncx" : "nav.xhtml";
  add(
    "O/package.opf",
    `<package xmlns="http://www.idpf.org/2007/opf" version="${two ? 2 : 3}.0" unique-identifier="uid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">${id}</dc:identifier><dc:title>Forest</dc:title><dc:language>en</dc:language><dc:rights>CC0</dc:rights>${two ? "" : '<meta property="dcterms:modified">2026-01-01T00:00:00Z</meta>'}<meta name="cover" content="art"/></metadata><manifest><item id="art" href="a.jpg" media-type="image/jpeg"/><item id="toc" href="${nav}" ${two ? 'media-type="application/x-dtbncx+xml"' : 'media-type="application/xhtml+xml" properties="nav"'}/>${names.map((n) => '<item id="' + n + '" href="' + n + '.xhtml" media-type="application/xhtml+xml"/>').join("")}</manifest><spine${two ? ' toc="toc"' : ""}>${names.map((n) => '<itemref idref="' + n + '"/>').join("")}</spine></package>`,
  );
  const book = await openBook(
    new File([new Uint8Array(sample)], "sample.epub"),
    signal,
  );
  files.set("O/a.jpg", book.files.get("cover.jpg")!);
  for (const n of names)
    add(
      "O/" + n + ".xhtml",
      page(
        n,
        "<h1>" +
          n +
          '</h1><p><img src="a.jpg" alt="Mountain"/>' +
          (kobo ? '<span class="koboSpan" id="kobo.1.1">Leaf</span>' : "Leaf") +
          (linked ? '<a href="Oak.xhtml">See Oak</a>' : "") +
          "</p>",
      ),
    );
  add(
    "O/" + nav,
    two
      ? `<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${id}"/><meta name="dtb:depth" content="1"/><meta name="dtb:totalPageCount" content="0"/><meta name="dtb:maxPageNumber" content="0"/></head><docTitle><text>Forest</text></docTitle><navMap>${names.map((n, i) => '<navPoint id="' + n + '" playOrder="' + (i + 1) + '"><navLabel><text>' + n + '</text></navLabel><content src="' + n + '.xhtml"/></navPoint>').join("")}</navMap></ncx>`
      : page(
          "Contents",
          '<nav epub:type="toc"><ol>' +
            names
              .map((n) => '<li><a href="' + n + '.xhtml">' + n + "</a></li>")
              .join("") +
            "</ol></nav>",
        ),
  );
  return {
    name: kobo ? "trees.kepub.epub" : "trees.epub",
    mimeType: "application/epub+zip",
    buffer: Buffer.from(await (await pack(files, signal)).arrayBuffer()),
  };
}
const editor = (p: Page) => p.locator(".editor");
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
      await page.getByLabel("Book file").setInputFiles(source);
      const e = editor(page);
      await expect(e.getByRole("region", { name: "Live preview" })).toHaveCSS(
        "position",
        "static",
      );
      await e.getByLabel("Title", { exact: true }).fill("Leaves & Light");
      await e.getByLabel("Author").fill("M. Tree");
      await e.getByLabel("Language code").fill("fr-CA");
      await e.getByLabel("Description").fill("A <story>");
      await e.getByText("Change cover").click();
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
      await e.getByText("Manage chapters").click();
      await e.getByLabel("Chapter 1", { exact: true }).fill("Pines");
      await e.getByLabel("Move chapter 3 up").click();
      page.once("dialog", (d) => d.accept());
      await e.getByLabel("Remove chapter 3").click();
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
      await e.getByText("Device preview").click();
      await expect(
        page.frameLocator("iframe").getByText("Pines"),
      ).toBeVisible();
      await page.getByLabel("Return to edits").click();
      await expect(
        editor(page).getByLabel("Title", { exact: true }),
      ).toHaveValue("Leaves & Light");
      await page.goto(origin + "/epub-reader/");
      await page
        .getByLabel("Book file")
        .setInputFiles({ name, mimeType: source.mimeType, buffer: bytes });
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
  page.once("dialog", (d) => d.accept());
  await e.getByText("Reset").click();
  await expect(title).toHaveValue("The Quiet Peak");
  await e.getByText("Change cover").click();
  await e.getByLabel("Cover file").setInputFiles({
    name: "bad.png",
    mimeType: "image/png",
    buffer: Buffer.from("fake"),
  });
  await expect(e.getByRole("alert")).toContainText("JPEG");
  page.once("dialog", (d) => d.accept());
  await e.getByText("Remove cover").click();
  await e.getByText("Manage chapters").click();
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
  await page.getByLabel("Book file").setInputFiles(await fixture(false, true));
  const e = editor(page);
  page.once("dialog", (d) => d.accept());
  await e.getByLabel("Remove chapter 2").click();
  await e.getByText("Export copy").click();
  await expect(e.getByRole("alert")).toContainText("links to this chapter");
  await e.getByRole("button", { name: "Undo", exact: true }).click();
  await page.goto(origin + "/manage-epub-chapters/");
  await page
    .getByLabel("Book file")
    .setInputFiles("apps/web/tests/fixtures/three.epub");
  await expect(e.getByLabel("Move chapter 1 down")).toBeDisabled();
});
test("unsaved edits survive a cancelled replacement and local validation errors", async ({
  page,
}) => {
  await page.goto(origin + "/edit-epub-metadata/");
  await page.getByText("Edit sample").click();
  const e = editor(page);
  await e.getByLabel("Language code").fill("invalid code");
  await expect(e.getByRole("alert")).toContainText("language");
  await expect(e.getByText("Export copy")).toBeDisabled();
  await e.getByLabel("Language code").fill("en");
  await e.getByLabel("Title", { exact: true }).fill("New story");
  await e.getByText("Read book").click();
  await expect(page.locator(".identity h2")).toHaveText("New story");
  await page.getByLabel("Return to edits").click();
  await page.locator("aside").getByText("Home", { exact: true }).click();
  const dialog = page.waitForEvent("dialog");
  const click = page.getByText("Select sample").click();
  const warning = await dialog;
  const message = warning.message();
  await warning.dismiss();
  await click;
  expect(message).toContain("unsaved");
  await expect(page.locator(".selected")).toContainText("New story");
});
