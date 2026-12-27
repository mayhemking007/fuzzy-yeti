import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { alreadyConverted } from "@fuzzy-yeti/epub-core/conversion";
import { openBook } from "@fuzzy-yeti/epub-core";
import { fixture } from "./fixture";
import { origin, serve } from "./export";
test.beforeEach(serve);
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const start = (p: Page) => button(p, "Convert to KEPUB");
const output = (p: Page) => p.getByRole("link", { name: "Download KEPUB" });
for (const two of [true, false])
  test(
    "EPUB " +
      (two ? "2" : "3") +
      " conversion preserves the current revision locally",
    async ({ page, browserName }, info) => {
      test.setTimeout(60000);
      const requests: string[] = [];
      page.on("request", (r) => {
        if (
          new URL(r.url()).origin !== origin ||
          r.postDataBuffer() ||
          !["HEAD", "GET"].includes(r.method()) ||
          /Forest|Pines|trees\.epub/.test(r.url())
        )
          requests.push(r.method() + " " + r.url());
      });
      await page.goto(
        origin + (two ? "/epub-to-kepub/" : "/edit-epub-metadata/"),
      );
      await page.getByLabel("Book file").setInputFiles(await fixture(two));
      if (!two) {
        const editor = page.locator(".editor");
        await editor.getByLabel("Title", { exact: true }).fill("Pines");
        await editor.getByText("Manage chapters").click();
        await editor.getByLabel("Move chapter 2 up").click();
        await editor.getByText("Convert to KEPUB").click();
      }
      await start(page).click();
      await expect(output(page)).toBeVisible({ timeout: 12000 });
      const pending = page.waitForEvent("download");
      await output(page).click();
      const download = await pending;
      const name = download.suggestedFilename();
      expect(name).toBe((two ? "Forest" : "Pines") + ".kepub.epub");
      const bytes = readFileSync(await download.path());
      const book = await openBook(
        new File([new Uint8Array(bytes)], name),
        new AbortController().signal,
      );
      expect(alreadyConverted(book)).toBe(true);
      expect(book.sections[0].title).toBe(two ? "Pine" : "Oak");
      expect(book.cover).toBe("O/a.jpg");
      if (process.env.EPUBCHECK_JAR && browserName === "chromium") {
        const path = info.outputPath(name);
        await download.saveAs(path);
        execFileSync("java", ["-jar", process.env.EPUBCHECK_JAR, path], {
          stdio: "inherit",
        });
      }
      await page.getByText("Preview on Kobo").click();
      await expect(page.locator(".preview-head")).toContainText(name);
      await expect(
        page
          .frameLocator("iframe")
          .getByText(two ? "Pine" : "Oak", { exact: true }),
      ).toBeVisible();
      await page.getByLabel("Read book", { exact: true }).click();
      await expect(page.getByLabel("Back to converter")).toBeVisible();
      await page.getByLabel("Back to converter").click();
      await expect(output(page)).toBeVisible();
      await page.getByText("Edit book", { exact: true }).click();
      const e = page.locator(".editor");
      if (two) await e.getByLabel("Title", { exact: true }).fill("Trees");
      else await e.getByRole("button", { name: "Undo" }).click();
      await e.getByText("Convert to KEPUB").click();
      await expect(start(page)).toBeVisible();
      await expect(output(page)).toHaveCount(0);
      expect(requests).toEqual([]);
    },
  );
test("mobile cancellation, failed worker, retry and sample download", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto(origin + "/epub-to-kepub/");
  let loaded = false;
  page.on("request", (r) => {
    if (r.url().endsWith(".wasm")) loaded = true;
  });
  await page.getByText("Convert sample").click();
  await expect(start(page)).toBeVisible();
  expect(loaded).toBe(false);
  const script = "**/convert.worker.js";
  await page.route(
    script,
    (r) =>
      r.fulfill({
        contentType: "text/javascript",
        body: "self.onmessage=()=>{}",
      }),
    { times: 1 },
  );
  await start(page).click();
  await button(page, "Cancel conversion").click();
  await expect(page.getByText(/Cancelled\./)).toBeVisible();
  await page.unroute(script);
  await page.route(script, (r) => r.abort(), { times: 1 });
  await start(page).click();
  await button(page, "Retry conversion").click();
  await expect(output(page)).toBeVisible({ timeout: 12000 });
  expect(loaded).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
test("rejects protected books and recognizes existing KEPUBs", async ({
  page,
}) => {
  await page.goto(origin + "/epub-to-kepub/");
  await page
    .getByLabel("Book file")
    .setInputFiles("apps/web/tests/fixtures/protected.epub");
  await expect(page.locator(".converter [role=alert]")).toContainText(
    /encrypted/i,
  );
  await button(page, "Choose another book").click();
  await page.getByLabel("Book file").setInputFiles({
    name: "renamed.epub",
    mimeType: "application/epub+zip",
    buffer: readFileSync("apps/web/tests/fixtures/kobo.kepub.epub"),
  });
  await expect(page.getByText("Already a KEPUB")).toBeVisible();
  await expect(start(page)).toHaveCount(0);
});
