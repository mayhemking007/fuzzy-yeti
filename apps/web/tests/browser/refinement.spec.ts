import { test, expect } from "@playwright/test";
import { origin, serve, sample } from "./export";
import { tools } from "../../src/catalogue";
test.beforeEach(serve);
test("palette, history, settings, keyboard and filtered catalogue", async ({
  page,
}) => {
  const trigger = page.getByRole("button", { name: "Search tools and pages" }),
    query = page.getByRole("combobox", { name: "Find a tool or page" });
  await trigger.click();
  await expect(query).toBeFocused();
  await query.fill("abcxyz");
  await expect(page.getByText(/No results found/)).toBeVisible();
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
  await expect(page.locator(".preferences")).toBeVisible();
  await expect(page.locator(".preferences")).not.toContainText(
    "About Fuzzy Yeti",
  );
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

test("tool guides show relevant examples, help and related routes on mobile", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 360, height: 800 });
  for (const tool of tools) {
    await page.goto(origin + tool.route + "/");
    // Wait for the live entry UI and fonts before WebKit scrolls to the FAQ.
    if (tool.group === "Create") {
      await expect(page.locator(".creator")).toBeVisible();
    } else {
      await expect(
        page.getByRole("button", { name: "Choose File" }),
      ).toBeEnabled();
    }
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const guide = page.getByRole("region", { name: "Tool guide" });
    await expect(guide.locator(".tool-proof")).toBeVisible();
    await expect(guide.locator("p").first()).toBeVisible();
    await expect(guide.getByRole("link")).toHaveCount(tool.related.length);
    for (const id of tool.related) {
      const target = tools.find((t) => t.id === id)!;
      await expect(
        guide
          .getByRole("link")
          .filter({ has: page.getByText(target.title, { exact: true }) }),
      ).toHaveAttribute("href", new RegExp("^/" + id + "/?$"));
    }
    await expect(guide.locator(".instructions li").first()).toBeVisible();
    expect(await guide.locator("details").count()).toBeGreaterThanOrEqual(3);
    for (const faq of await guide.locator("details").all()) {
      const question = faq.locator("summary");
      await expect(faq.locator("p")).toBeHidden();
      await question.press("Enter");
      await expect(faq.locator("p")).toBeVisible();
      await question.press("Space");
      await expect(faq.locator("p")).toBeHidden();
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);
  }
  await page.locator(".guide nav a").first().click();
  await expect(page).toHaveURL(/kepub-reader/);
});
test("grouped actions and workshop breadcrumb retain the selected file", async ({
  page,
}) => {
  const filename = "mountain".repeat(25) + ".epub";
  await page.getByLabel("Book file").setInputFiles({
    name: filename,
    mimeType: "application/epub+zip",
    buffer: sample,
  });
  const panel = page.locator(".selected");
  await expect(
    panel.getByRole("group", { name: "Read" }).locator(".primary"),
  ).toHaveText("Read Book");
  await expect(
    panel.getByRole("group", { name: "Edit" }).getByRole("link"),
  ).toHaveCount(3);
  await expect(panel.getByRole("group", { name: "Convert" })).toBeVisible();
  await page.setViewportSize({ width: 360, height: 780 });
  await expect(panel).toContainText(filename);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator("aside").getByText("All Tools", { exact: true }).click();
  await expect(page).toHaveURL(/tools/);
  await page.locator(".crumb").getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL(origin + "/");
  await expect(panel).toContainText(filename);
});

test("page search navigates across groups and keeps the selected upload", async ({
  page,
}) => {
  await page.getByLabel("Book file").setInputFiles({
    name: "my-book.epub",
    mimeType: "application/epub+zip",
    buffer: sample,
  });
  await expect(page.locator(".selected")).toContainText("my-book.epub");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Search tools and pages" });
  const input = dialog.getByRole("combobox");
  await expect(
    dialog.getByRole("group", { name: "Tools" }).getByRole("option"),
  ).toHaveCount(9);
  const pages = dialog.getByRole("group", { name: "Pages" });
  await expect(pages.getByRole("option")).toHaveCount(10);
  await input.press("ArrowUp");
  await expect(pages.getByRole("option").last()).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await input.fill("coffee");
  await input.press("Enter");
  await expect(page).toHaveURL(/support/);
  await page.locator(".crumb").getByRole("link", { name: "Home" }).click();
  await expect(page.locator(".selected")).toContainText("my-book.epub");
});
test("support routes suggestions and bugs to editable feedback categories", async ({
  page,
}) => {
  for (const [action, category] of [
    ["Report a bug", "bug"],
    ["Suggest a feature", "feature"],
    ["Share feedback", "feedback"],
    ["Get in touch", "partnership"],
    ["Say hello", "hello"],
  ] as const) {
    await page.goto(origin + "/support/");
    await page.getByRole("link", { name: action }).click();
    const choice = page.getByRole("combobox", { name: "Category" });
    await expect(choice).toHaveValue(category);
    await choice.selectOption("feedback");
    await expect(choice).toHaveValue("feedback");
  }
  await page.goto(origin + "/feedback/?category=unknown");
  await expect(page.getByRole("combobox", { name: "Category" })).toHaveValue(
    "feedback",
  );
});
test("footer opens support and copies the canonical website URL when clipboard is blocked", async ({
  page,
}) => {
  await expect(page.getByRole("button", { name: "Choose File" })).toBeEnabled();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page
    .locator("footer")
    .getByRole("link", { name: "Support Fuzzy Yeti" })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Keep the Yeti going.",
  );
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    }),
  );
  await page.getByRole("button", { name: "Copy website link" }).click();
  await expect(page.locator("main [role=status]")).toHaveText(
    "Copy this link to share Fuzzy Yeti: https://fuzzyyeti.site/",
  );
});

test("sharing sends the canonical website URL to the clipboard", async ({
  page,
}) => {
  await page.goto(origin + "/support/?reason=example#share");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (value: string) => {
          document.body.dataset.testClipboard = value;
        },
      },
    });
  });
  await page.getByRole("button", { name: "Copy website link" }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-test-clipboard",
    "https://fuzzyyeti.site/",
  );
  await expect(page.locator("main [role=status]")).toHaveText(
    "Website link copied.",
  );
});
