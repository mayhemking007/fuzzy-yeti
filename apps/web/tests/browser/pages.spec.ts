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
  await expect(
    page.locator("footer a[target=_blank]:not(.coffee-link)"),
  ).toHaveCount(0);
});
test("settings links respect the toolbar, contact validates reply addresses", async ({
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
  await expect(page.getByText("Something went wrong")).toBeVisible();
  await expect(page.locator("form input:invalid")).toHaveCount(1);
});

test("privacy section links and complete software notices are reachable", async ({
  page,
}) => {
  await page.goto(origin + "/privacy/");
  await page
    .getByRole("navigation", { name: "Privacy Policy contents" })
    .getByRole("link", { name: "Optional analytics" })
    .press("Enter");
  const section = page.getByRole("heading", { name: "Optional analytics" });
  await expect(page).toHaveURL(/#analytics$/);
  await expect(section).toBeFocused();
  expect((await section.boundingBox())!.y).toBeGreaterThanOrEqual(60);

  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Open Source & Licenses" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Built with open source." }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Read the complete software and font notices" })
    .click();
  await expect(page).toHaveURL(/\/notices\.txt$/);
  await expect(page.locator("body")).toContainText("OFL");
});

test("About and legal pages use their intended identity and headings", async ({
  page,
}) => {
  await page.goto(origin + "/about/");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText([
    "It started with a book.",
    "Good things should be simple.",
    "There are more pages to turn.",
  ]);
  await expect(main).not.toContainText("Sarthak");
  await expect(main.getByRole("link", { name: "Privacy Policy" })).toHaveCount(
    0,
  );
  for (const slug of ["privacy", "terms"]) {
    await page.goto(origin + "/" + slug + "/");
    await expect(
      main.getByRole("heading", { name: "Contact us" }),
    ).toBeVisible();
    await expect(main.locator("time")).toHaveAttribute(
      "datetime",
      /^\d{4}-\d{2}-\d{2}$/,
    );
  }
});
