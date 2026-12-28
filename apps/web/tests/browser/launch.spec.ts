import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { origin, serve } from "./export";
import { tools } from "../../src/catalogue";
test.beforeEach(serve);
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
  await expect(page.getByText(/Contributions are closed/)).toBeVisible();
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
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      for (const v of results.violations)
        for (const n of v.nodes)
          failures.add(
            v.id +
              " " +
              n.target.join() +
              " " +
              n.failureSummary?.slice(0, 125),
          );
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
