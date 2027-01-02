import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { serveOrigin } from "../browser/export";
const site = "https://workshop.example.org";
test.beforeEach(async ({ page }) => {
  await serveOrigin(page, site);
});
test("no collection until consent, same browser across tabs, immediate withdrawal", async ({
  page,
  context,
}) => {
  const reports: {
    event: string;
    distinct_id: string;
    properties: { analytics_session: string };
  }[] = [];
  await context.route("https://us.i.posthog.com/**", (route) => {
    reports.push(route.request().postDataJSON());
    return route.fulfill({
      headers: { "Access-Control-Allow-Origin": site },
      body: "{}",
    });
  });
  const banner = page.getByRole("region", {
    name: "Help improve Fuzzy Yeti",
  });
  await expect(banner).toBeVisible();
  await page.evaluate(() => localStorage.setItem("fy-metrics", "yes"));
  await page.goto(site + "/epub-reader/?private=Secret#secret");
  await expect(banner).toBeVisible();
  expect(reports).toHaveLength(0);
  await banner.getByRole("button", { name: "No thanks" }).click();
  await page.reload();
  await expect(banner).toHaveCount(0);
  expect(
    await page.evaluate(() => localStorage.getItem("fy-analytics")),
  ).not.toContain("browserId");
  expect(reports).toHaveLength(0);
  const settings = await context.newPage();
  await settings.goto(site + "/settings/");
  const toggle = settings.getByRole("switch", { name: "Usage analytics" });
  await expect(toggle).not.toBeChecked();
  await toggle.press("Space");
  await expect(toggle).toBeChecked();
  await page.reload();
  await expect
    .poll(() => reports.some((e) => e.event === "tool_entry"))
    .toBe(true);
  const id = reports[0]!.distinct_id;
  expect(JSON.stringify(reports)).not.toMatch(/secret|private/i);
  const count = reports.length;
  await page.reload();
  await expect.poll(() => reports.length).toBeGreaterThan(count);
  expect(new Set(reports.map((e) => e.distinct_id))).toEqual(new Set([id]));
  expect(reports.filter((e) => e.event === "session_started")).toHaveLength(1);
  expect(reports.some((e) => e.event === "return_visit")).toBe(false);
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  const stopped = reports.length;
  await page.goto(site + "/settings/");
  await expect(
    page.getByRole("switch", { name: "Usage analytics" }),
  ).not.toBeChecked();
  expect(reports).toHaveLength(stopped);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    id,
  );
  await toggle.click();
  await expect(
    page.getByRole("switch", { name: "Usage analytics" }),
  ).toBeChecked();
  expect(
    await page.evaluate(() => localStorage.getItem("fy-analytics")),
  ).not.toContain(id);
});
test("dismissal and protected surfaces", async ({ page }) => {
  const banner = page.locator(".analytics-banner");
  await expect(banner).toBeVisible();
  await page.goto(site + "/privacy/");
  await expect(banner).toHaveCount(0);
  await page.goto(site + "/text-to-epub/");
  await expect(banner).toBeVisible();
  await page
    .getByRole("button", { name: "Start writing", exact: true })
    .click();
  await expect(page.locator(".writing-desk")).toBeVisible();
  await expect(banner).toBeHidden();
  await page.goto(site + "/");
  await expect(banner).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(banner).toBeHidden();
  await page.reload();
  await expect(banner).toBeHidden();
  expect(
    await page.evaluate(() => localStorage.getItem("fy-analytics")),
  ).toBeNull();
});
test("narrow dark layout, opt in and analytics outage", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.getByRole("switch", { name: "Dark theme" }).first().click();
  const button = page.getByRole("button", { name: "Accept" });
  await expect(button).toBeInViewport();
  await page.screenshot({ path: info.outputPath("mobile.png") });
  if (info.project.name === "chromium" || !info.project.name) {
    const result = await new AxeBuilder({ page })
      .include(".analytics-banner")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(result.violations).toEqual([]);
  }
  await button.click();
  await page.goto(site + "/epub-reader/");
  await page.getByText("Read sample").click();
  await expect(page.locator(".reader")).toBeVisible();
});
