import { coffeeUrl } from "../../src/coffee";
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { origin, serve } from "./export";
import { tools } from "../../src/catalogue";
test.beforeEach(serve);
async function accessibilityIssues(page: Page) {
  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  return scan.violations.flatMap((rule) =>
    rule.nodes.map((node) =>
      [rule.id, node.target.join(), node.failureSummary].join(" "),
    ),
  );
}
test("static pages and local indexing safeguards", async ({ page }) => {
  const notices = readFileSync("apps/web/out/notices.txt", "utf8");
  expect(notices).toMatch(/saxes@[^\n]+\nISC\nThe ISC License/);
  expect(notices).toMatch(/client-only@[^\n]+\nMIT\nMIT License/);
  const home = readFileSync("apps/web/out/index.html", "utf8");
  for (const family of ["inter", "fraunces"]) {
    expect(home).toContain(
      'href="/_next/static/media/' + family + "-latin-wght-normal.",
    );
  }
  const article = readFileSync(
    "apps/web/out/article-to-epub/index.html",
    "utf8",
  );
  expect(article).toContain(
    '<p class="intro creation-intro">Import a public page',
  );
  for (const slug of [
    ...tools.map((t) => t.id),
    "privacy",
    "settings",
    "about",
    "feedback",
    "contact",
    "changelog",
    "terms",
    "help",
    "support",
    "licenses",
    "tools",
  ]) {
    const html = readFileSync("apps/web/out/" + slug + "/index.html", "utf8");
    expect(html).toContain('name="description"');
    expect(html).toContain("Content-Security-Policy");
    expect(html).toContain("noindex");
    expect(html).toContain("<h1");
  }
  await page.goto(origin + "/support/");
  const coffee = coffeeUrl;
  await expect(page.locator("aside a[href*=help]")).toHaveCount(0);
  await expect(page.locator("aside a[href*=support]")).toBeVisible();
  if (coffee) {
    const links = page.getByRole("link", { name: /Buy me a coffee/i });
    await expect(links).toHaveCount(3);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute("href", coffee);
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noreferrer/);
    }
  } else {
    await expect(
      page.getByText("Contributions are unavailable right now."),
    ).toBeVisible();
    await expect(page.locator("aside a[href*='buymeacoffee']")).toHaveCount(0);
  }
  const footer = page.locator("footer");
  for (const slug of [
    "tools",
    "about",
    "help",
    "changelog",
    "contact",
    "feedback",
    "support",
    "privacy",
    "terms",
    "licenses",
  ]) {
    await expect(
      footer.locator(
        slug === "feedback"
          ? 'a[href*="reason=feedback"]'
          : 'a[href="/' + slug + '/"]',
      ),
    ).toBeVisible();
  }
  await page.goto(origin + "/contact/");
  await expect(page.getByRole("button", { name: "Send a note" })).toBeVisible();
  expect(readFileSync("apps/web/out/robots.txt", "utf8")).toContain(
    "Disallow: /",
  );
});
test("workshop accessibility and narrow screens", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Run axe once");
  test.setTimeout(120000);
  const failures = new Set<string>();
  for (const slug of [
    "",
    ...tools.map((t) => t.id),
    "help",
    "privacy",
    "settings",
    "about",
    "contact",
    "changelog",
    "terms",
    "licenses",
    "support",
  ]) {
    await page.goto(origin + "/" + (slug ? slug + "/" : ""));
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole("heading", { level: 1 }).first().waitFor();
    for (const mobile of [false, true]) {
      if (mobile) {
        await page.setViewportSize({ width: 360, height: 780 });
        if (
          (await page.getByLabel("Dark theme").getAttribute("aria-checked")) ===
          "false"
        )
          await page.getByLabel("Dark theme").click();
      } else if (
        (await page.getByLabel("Dark theme").getAttribute("aria-checked")) ===
        "true"
      )
        await page.getByLabel("Dark theme").click();
      for (const issue of await accessibilityIssues(page))
        failures.add(slug + " " + issue);
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        failures.add(slug + " overflow");
    }
  }
  expect([...failures]).toEqual([]);
});

test("active workspace controls remain accessible on tablet and desktop", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Run axe once");
  test.setTimeout(90000);
  const failures: string[] = [];
  for (const [slug, selector] of [
    ["epub-reader", ".reader"],
    ["ebook-preview", ".preview"],
    ["edit-epub-metadata", ".editor"],
    ["text-to-epub", ".writing-desk"],
  ] as const) {
    await page.goto(origin + "/" + slug + "/");
    if (slug === "text-to-epub")
      await page.getByRole("button", { name: "Start writing" }).click();
    else await page.locator(".sample button").click();
    await expect(page.locator(selector)).toBeVisible();
    if (slug === "epub-reader" || slug === "ebook-preview")
      await expect(page.frameLocator("iframe").locator("body")).toContainText(
        "Every morning",
      );
    for (const width of [1280, 768, 360]) {
      await page.setViewportSize({ width, height: 850 });
      await expect(page.locator("footer.product-footer")).toBeHidden();
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
      if (width === 360) continue;
      for (const issue of await accessibilityIssues(page))
        failures.push([slug, width, issue].join(" "));
    }
  }
  expect(failures).toEqual([]);
});

const profile = coffeeUrl;
if (profile)
  test("coffee opens separately and keeps a local draft", async ({
    page,
    context,
  }) => {
    await context.route("https://**.buymeacoffee.com/**", (route) =>
      route.fulfill({ body: "Profile" }),
    );
    await context.route("https://buymeacoffee.com/**", (route) =>
      route.fulfill({ body: "Profile" }),
    );
    await page.goto(origin + "/text-to-epub/");
    await page.getByRole("button", { name: "Start writing" }).click();
    await page.locator(".creator .tiptap").fill("Keep this chapter");
    await page.getByLabel("Back to Create New EPUB").click();
    await page.getByLabel("Collapse navigation").click();
    const coffee = page.locator("aside .coffee-link");
    await coffee.focus();
    await expect(page.locator(".rail-tip")).toHaveText("Buy me a coffee");
    await expect(coffee.locator(".coffee-arrow")).toBeHidden();
    const popup = page.waitForEvent("popup");
    await coffee.click();
    const tab = await popup;
    await tab.waitForURL(profile);
    await tab.close();
    await page.getByLabel("Expand navigation").click();
    await page.locator("aside").getByText("Create New EPUB").click();
    await page.getByRole("button", { name: "Resume draft" }).click();
    await expect(page.locator(".creator .tiptap")).toContainText(
      "Keep this chapter",
    );
  });
