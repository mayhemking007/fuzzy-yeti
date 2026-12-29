import { test, expect } from "@playwright/test";
import { origin, serve } from "./export";
import { questions } from "../../src/helpContent";
import { releases } from "../../src/releases";
test.beforeEach(serve);
test("local help search, categories and keyboard answers", async ({ page }) => {
  await page.goto(origin + "/help/");
  const input = page.getByRole("searchbox", { name: "Search help" }),
    rows = page.locator("main details");
  await expect(rows).toHaveCount(questions.length);
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await input.fill("MaXiMuM");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText(["32 MiB"]);
  await input.fill("megapixels");
  await expect(rows).toHaveCount(1);
  const question = page.locator("main summary");
  await question.press("Enter");
  await expect(
    page
      .getByRole("link", { name: "Change Book Cover" })
      .and(page.locator("details a")),
  ).toHaveAttribute("href", /change-epub-cover/);
  await question.press("Space");
  await expect(rows.locator("p")).toBeHidden();
  await input.fill("rename reorder");
  await expect(rows).toHaveCount(1);
  await page.getByRole("button", { name: "Privacy & files" }).click();
  await expect(page.getByText(/No questions found/)).toBeVisible();
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(input).toBeFocused();
  await expect(rows).toHaveCount(questions.length);
  await page.getByRole("button", { name: "Converting books" }).click();
  await expect(rows).toHaveCount(
    questions.filter((q) => q.category === "converting").length,
  );
  expect(
    requests.filter((url) =>
      /megapixels|maximum|rename|reorder|api[/]v1/i.test(url),
    ),
  ).toEqual([]);
});
test("release metadata and optional sections follow the published content", async ({
  page,
}) => {
  await page.goto(origin + "/changelog/");
  const entries = page.locator(".releases section");
  await expect(entries.locator("h2")).toHaveText(releases.map((r) => r.title));
  const dates = releases.flatMap((r) => (r.date ? [r.date] : []));
  expect(dates).toEqual([...dates].sort().reverse());
  await expect(entries.locator("time")).toHaveCount(dates.length);
  for (const [i, r] of releases.entries())
    await expect(entries.nth(i).locator("h3")).toHaveCount(
      [r.features, r.improvements, r.fixes].filter((a) => a?.length).length,
    );
  const creator = page.getByRole("link", { name: "Sarthak", exact: true });
  await expect(creator).toHaveAttribute(
    "href",
    "https://sarthak-chaturvedi.com",
  );
  await expect(creator).toHaveAttribute("rel", "noopener noreferrer");
  await expect(creator).toHaveAttribute("target", "_blank");
});
test("settings links respect the toolbar, contact keeps the subject hidden", async ({
  page,
}) => {
  await page.goto(origin + "/settings/");
  await page
    .getByRole("navigation", { name: "Settings sections" })
    .getByText("Reading preferences")
    .press("Enter");
  await expect(page).toHaveURL(/#reading$/);
  await expect(page.locator("#reading")).toBeFocused();
  expect(
    (await page.locator("#reading").boundingBox())!.y,
  ).toBeGreaterThanOrEqual(60);
  await page.goto(origin + "/contact/");
  await expect(page.locator("form input:visible")).toHaveCount(2);
  await page.getByLabel("Email for a reply (optional)").fill("invalid");
  await page.getByLabel("Message", { exact: true }).fill("Hi");
  await page.getByRole("button", { name: "Send a note" }).click();
  await expect(page.locator("form input:invalid")).toHaveCount(1);
});
