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
test("feedback is opt-in, retains failed drafts and retries idempotently", async ({
  page,
}) => {
  const sent: string[] = [];
  await page.route("**/api/v1/feedback", (route) => {
    const req = route.request();
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST",
    };
    if (req.method() === "OPTIONS")
      return route.fulfill({ status: 204, headers });
    sent.push(req.postData()!);
    return route.fulfill({
      status: sent.length === 1 ? 503 : 201,
      headers,
      json: { data: { received: true } },
    });
  });
  await page.locator("aside").getByText("Feedback").click();
  const input = page.getByLabel("Your feedback");
  await input.fill("Test note");
  expect(sent).toHaveLength(0);
  const submit = page.getByRole("button", { name: "Send feedback" });
  await submit.click();
  await expect(page.getByText(/could not be confirmed/)).toBeVisible();
  await expect(input).toHaveValue("Test note");
  await submit.click();
  await expect(page.getByText(/feedback was received/)).toBeVisible();
  expect(sent).toHaveLength(2);
  expect(sent[0]).toBe(sent[1]);
  expect(Object.keys(JSON.parse(sent[0]!)).sort()).toEqual([
    "category",
    "id",
    "message",
  ]);
  await expect(input).toHaveValue("");
});
test("static pages and local indexing safeguards", async ({ page }) => {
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
    await expect(page.getByText(/Contributions are closed/)).toBeVisible();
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
    await expect(footer.locator('a[href="/' + slug + '/"]')).toBeVisible();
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
    "feedback",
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

test("Contact keeps personal notes separate and supports optional subjects", async ({
  page,
}) => {
  await page.goto(origin + "/support/");
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.getByRole("link", { name: "Get in touch" }).click();
  await expect(
    page.locator('input[type="hidden"][name="subject"]'),
  ).toHaveValue("Collaboration or partnership");
  await page.goto(origin + "/support/");
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.getByRole("link", { name: /Say hi/ }).click();
  await expect(
    page.locator('input[type="hidden"][name="subject"]'),
  ).toHaveValue("Just saying hello");
  const sent: string[] = [];
  await page.route("**/api/v1/feedback", (route) => {
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST",
    };
    if (route.request().method() === "OPTIONS")
      return route.fulfill({ status: 204, headers });
    sent.push(route.request().postData()!);
    return route.fulfill({
      status: sent.length === 1 ? 503 : 201,
      headers,
      json: { data: { received: true } },
    });
  });
  const button = page.getByRole("button", { name: "Send a note" }),
    input = page.getByLabel("Message", { exact: true });
  await input.fill("  ");
  await button.click();
  await expect(page.getByText("Please write a message.")).toBeVisible();
  await input.fill("Hi there");
  await page.getByLabel("Name (optional)").fill(" Reader ");
  await button.click();
  await expect(page.getByText(/could not be confirmed/)).toBeVisible();
  await expect(input).toHaveValue("Hi there");
  await button.click();
  await expect(page.getByText(/Thanks for reaching out/)).toBeVisible();
  expect(sent).toHaveLength(2);
  expect(sent[1]).toBe(sent[0]);
  expect(JSON.parse(sent[0]!)).toEqual({
    id: expect.any(String),
    category: "contact",
    name: "Reader",
    subject: "Just saying hello",
    message: "Hi there",
  });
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
    await page.getByLabel("Back to workshop").click();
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
    await expect(page.locator(".creator .tiptap")).toContainText(
      "Keep this chapter",
    );
  });
