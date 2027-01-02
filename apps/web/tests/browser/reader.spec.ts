import { fixture } from "./fixture";
import { test, expect, type Page } from "@playwright/test";
import { returnFromView, openView, serve, origin } from "./export";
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
  await page.goto(
    origin + (name.includes("kepub") ? "/kepub-reader/" : "/epub-reader/"),
  );
  await page
    .getByLabel("Book file")
    .setInputFiles("apps/web/tests/fixtures/" + name + ".epub");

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
test("Escape cancels a pending fullscreen request", async ({ page }) => {
  await page.goto(origin + "/epub-reader/");
  await page.getByText("Read sample").click();
  await expect(page.locator(".progress")).toContainText("Page 1 of");
  await page.evaluate(() => {
    let active: Element | null = null;
    Object.defineProperty(document, "fullscreenEnabled", { value: true });
    Object.defineProperty(document, "fullscreenElement", { get: () => active });
    const reader = document.querySelector(".reader")!;
    reader.requestFullscreen = () => {
      return new Promise<void>((resolve) => {
        window.addEventListener(
          "finish-entry",
          () => {
            active = reader;
            resolve();
            document.dispatchEvent(new Event("fullscreenchange"));
          },
          { once: true },
        );
      });
    };
    document.exitFullscreen = async () => {
      active = null;
      document.dispatchEvent(new Event("fullscreenchange"));
    };
  });
  const contents = page.getByLabel("Contents", { exact: true });
  await page.getByLabel("Distraction-free mode", { exact: true }).click();
  await expect(page.getByLabel("Exit distraction-free mode")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(contents).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("finish-entry")));
  expect(await page.evaluate(() => document.fullscreenElement === null)).toBe(
    true,
  );
  await expect(contents).toBeVisible();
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
  await page.getByRole("button", { name: "Sepia", exact: true }).click();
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
  await page.getByLabel("Back to EPUB Reader").click();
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

test("a passage inside one long paragraph survives reflow and workspace changes", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 1280, height: 800 });
  const text = Array.from(
    { length: 1300 },
    (_, i) => "Passage " + i + " under the trees.",
  ).join(" ");
  await page
    .getByLabel("Book file")
    .setInputFiles(await fixture(false, false, false, text));
  await expect(page.locator(".selected")).toBeVisible();
  await page.locator("aside").getByText("EPUB Reader", { exact: true }).click();
  await page.getByText("Resume EPUB Reader", { exact: true }).click();
  const para = frame(page).locator("p").filter({ hasText: "Passage 1299" });
  await expect(para).toBeAttached();
  const progress = page.getByLabel("Reading progress");
  await expect(progress).toBeEnabled();
  await progress.press("ArrowRight");
  await progress.press("ArrowRight");
  await expect(page.locator(".progress")).toContainText("Page 3 of");
  const character = await page.evaluate(() =>
    Object.entries(localStorage)
      .filter(([key]) => key.startsWith("fy-reader:"))
      .map(([, v]) => JSON.parse(v).character)
      .find(Number.isInteger),
  );
  expect(character).toBeGreaterThan(0);
  async function visible() {
    await expect
      .poll(() =>
        para.evaluate((el, index) => {
          const r = el.ownerDocument.createRange();
          r.setStart(el.firstChild!, index);
          r.setEnd(el.firstChild!, index + 1);
          const box = el.closest("main")!.getBoundingClientRect(),
            c = r.getBoundingClientRect();
          return (
            c.left >= box.left - 1 &&
            c.right <= box.right + 1 &&
            c.bottom > box.top &&
            c.top < box.bottom
          );
        }, character),
      )
      .toBe(true);
  }
  await visible();
  await page
    .getByRole("button", { name: "Reading settings", exact: true })
    .click();
  await page.getByRole("button", { name: "Framed" }).click();
  await page.getByLabel("Reading width").press("Home");
  await page.getByLabel("Font size").press("ArrowRight");
  await page.getByLabel("Line spacing").press("ArrowRight");
  await page.getByLabel("Margins").press("ArrowRight");
  await page.getByLabel("Typeface").selectOption("Sans serif");
  await page.getByLabel("Close settings").click();
  await expect(page.locator(".leaf")).toHaveCSS("max-width", "540px");
  await visible();
  await page.getByLabel("Distraction-free mode", { exact: true }).click();
  await expect(page.locator(".quiet .progress")).toBeVisible();
  await visible();
  await page.getByLabel("Exit distraction-free mode").click();
  await visible();
  await page.getByRole("link", { name: "Device Preview" }).click();
  await expect(page.locator(".preview")).toBeVisible();
  await visible();
  await page.getByRole("button", { name: "Landscape" }).click();
  await visible();
  await page.getByRole("button", { name: "Mobile", exact: true }).click();
  await visible();
  await page.getByRole("link", { name: "Read book" }).click();
  await expect(page.locator(".reader")).toHaveAttribute(
    "data-layout",
    "Framed",
  );
  await page.setViewportSize({ width: 375, height: 700 });
  await visible();
  await page
    .getByRole("button", { name: "Reading settings", exact: true })
    .click();
  await page.getByRole("button", { name: "Scroll", exact: true }).click();
  await page.getByRole("button", { name: "Seamless" }).click();
  await page.getByLabel("Close settings").click();
  await expect(page.locator(".reader")).toHaveAttribute(
    "data-layout",
    "Seamless",
  );
  await visible();
});
test("immersive fallback keeps theme, progress, and keyboard controls", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(document, "fullscreenEnabled", { value: false }),
  );
  await open(page, "three");
  const theme = page.getByRole("button", { name: /Reading theme:/ });
  await theme.click();
  await expect(page.locator(".reader")).toHaveAttribute("data-paper", "Sepia");
  await page.getByLabel("Distraction-free mode", { exact: true }).click();
  await theme.click();
  await expect(page.locator(".reader")).toHaveAttribute("data-paper", "Dark");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".progress")).toContainText("Page 2 of");
  await page.keyboard.press("Escape");
  await expect(page.locator(".readerbar")).toBeVisible();
  await expect(page.locator(".progress")).toContainText("Page 2 of");
});

test("reader migrates old preferences and clears the active position", async ({
  page,
}) => {
  await page.evaluate(() =>
    localStorage.setItem(
      "fy-reader:settings",
      JSON.stringify({
        font: "Serif",
        size: 21,
        spacing: 1.6,
        margin: 8,
        appearance: "Sepia",
        mode: "Pages",
      }),
    ),
  );
  await open(page, "three");
  await expect(page.locator(".reader")).toHaveAttribute("data-layout", "Paper");
  await expect(page.locator(".reader")).toHaveAttribute("data-paper", "Sepia");
  await page.getByLabel("Next chapter").click();
  await page.getByLabel("Back to EPUB Reader").click();
  await page.getByLabel("Open settings").click();
  await page
    .getByRole("button", { name: "Clear saved reading progress" })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Clear saved reading progress" })
    .click();
  await page.locator("aside").getByText("EPUB Reader", { exact: true }).click();
  await page.getByText("Resume EPUB Reader", { exact: true }).click();
  await expect(page.locator(".progress")).toContainText("Page 1 of");
  await expect(frame(page).getByText("First snow")).toBeInViewport();
});

test("the passage follows a reordered chapter and falls back after removal", async ({
  page,
}) => {
  await page.getByLabel("Book file").setInputFiles(await fixture(false));
  await expect(page.locator(".selected")).toBeVisible();
  await page.locator("aside").getByText("EPUB Reader", { exact: true }).click();
  await page.getByText("Resume EPUB Reader", { exact: true }).click();
  await page.getByLabel("Next chapter").click();
  await expect(page.locator(".running")).toHaveText("Oak");
  await page.getByLabel("Back to EPUB Reader").click();
  await page.locator(".selected").getByText("Manage Book Chapters").click();
  const editor = page.locator(".editor");
  await editor.getByLabel("Move chapter 2 down").click();
  const reordered = await openView(page, editor.getByText("Read book"));
  await expect(reordered.locator(".running")).toHaveText("Oak");
  await expect(reordered.getByLabel("Next chapter")).toBeDisabled();
  await returnFromView(reordered, "Return to edits");
  await editor.getByText("Manage Book Chapters", { exact: true }).click();
  await editor.getByLabel("Remove chapter 3").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Continue" })
    .click();
  const removed = await openView(page, editor.getByText("Read book"));
  await expect(removed.locator(".running")).toHaveText("Pine");
});
