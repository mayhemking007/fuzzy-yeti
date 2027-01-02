import { test, expect } from "@playwright/test";
import { origin, serve } from "./export";
test.beforeEach(serve);
test.beforeEach(async ({ page }) => {
  await page.route("https://challenges.cloudflare.com/**", (r) =>
    r.fulfill({
      contentType: "application/javascript",
      body: 'window.turnstile={render:(el,o)=>{o.callback("mock-token");return "mock"},remove:()=>{}}',
    }),
  );
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          document.body.dataset.copy = text;
        },
      },
    }),
  );
});
test("contact adapts and preserves a private draft", async ({ page }) => {
  await page.goto(origin + "/contact/?reason=unknown&tool=bad");
  const category = page.getByLabel("Category"),
    message = page.getByRole("textbox", { name: "Message", exact: true });
  await expect(category).toHaveValue("hello");
  await expect(page.getByLabel("Tool (optional)")).toHaveCount(0);
  await message.fill("A private note");
  await page.getByLabel("Name (optional)").fill("Jane");
  await page.getByText("Found a bug?").click();
  await expect(category).toHaveValue("bug");
  await expect(message).toHaveAttribute("placeholder", /What happened/);
  await page.getByLabel("Tool (optional)").selectOption("ebook-preview");
  await expect(page).toHaveURL(
    origin + "/contact/?reason=bug&tool=ebook-preview",
  );
  await category.selectOption("feature");
  await expect(page.getByText("Have an idea?")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByText("Send suggestion")).toBeVisible();
  await category.selectOption("partnership");
  await expect(
    page.getByLabel("Email for a reply (required)"),
  ).toHaveJSProperty("required", true);
  await expect(message).toHaveValue("A private note");
  await expect(page.getByLabel("Name (optional)")).toHaveValue("Jane");
  await expect(page.getByLabel("Tool (optional)")).toHaveCount(0);
  await expect(page).toHaveURL(origin + "/contact/?reason=partnership");
  await page.goto(origin + "/feedback/?category=bug&tool=epub-reader");
  await expect(page.getByLabel("Tool (optional)")).toHaveValue("epub-reader");
  await expect(page.locator('aside [aria-current="page"]')).toContainText(
    "Contact",
  );
  await page.goto(origin + "/support/");
  await page.getByRole("link", { name: "Get in touch" }).click();
  await expect(category).toHaveValue("partnership");
});
test("failed attempts keep content and reuse identity until a change or acceptance", async ({
  page,
}) => {
  test.skip(
    !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
    "Run with the CI widget key",
  );
  const requests: { id: string; timestamp: string }[] = [];
  const errors = [
    "DAILY_QUOTA_EXCEEDED",
    "MONTHLY_QUOTA_EXCEEDED",
    "TEMPORARILY_UNAVAILABLE",
    "NETWORK",
    "RATE_LIMITED",
  ];
  await page.route("**/api/v1/contact", async (r) => {
    const headers = {
      "access-control-allow-origin": origin,
      "access-control-allow-headers": "content-type",
      "access-control-allow-methods": "POST",
    };
    if (r.request().method() === "OPTIONS")
      return r.fulfill({ status: 204, headers });
    requests.push(r.request().postDataJSON());
    const code = errors.shift();
    if (code === "NETWORK") return r.abort();
    await new Promise((resolve) => setTimeout(resolve, 500));
    return r.fulfill({
      status: code ? 429 : 201,
      headers,
      json: code
        ? { error: { code: "CONTACT_" + code } }
        : { success: true, data: { received: true } },
    });
  });
  await page.goto(origin + "/contact/?reason=feedback&tool=ebook-preview");
  const message = page.getByRole("textbox", { name: "Message", exact: true });
  await message.fill("Books & tea? #1");
  await page.getByLabel("Name (optional)").fill("A + B");
  const submit = page.locator(".feedback .primary");
  await submit.click();
  await expect(submit).toBeDisabled();
  await expect(
    page.getByText("Need another way to send your message?"),
  ).toBeVisible();
  const href = await page.getByText("Send via email").getAttribute("href");
  const params = new URL(href!).searchParams;
  expect(params.get("subject")).toBe("[Fuzzy Yeti · Feedback] Device Preview");
  expect(params.get("body")).toContain("A + B");
  expect(params.get("body")).toContain("Books & tea? #1");
  await page.getByText("Copy message").click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-copy",
    /Books & tea/,
  );
  for (let i = 0; i < 4; i++) {
    await submit.click();
    await expect(submit).toBeEnabled();
    await expect(message).toHaveValue("Books & tea? #1");
  }
  await expect(page.getByText(/Please wait before/)).toBeVisible();
  expect(new Set(requests.map((r) => r.id)).size).toBe(1);
  expect(new Set(requests.map((r) => r.timestamp)).size).toBe(1);
  await message.fill("Changed");
  await submit.click();
  await expect(page.getByText("Thanks for reaching out!")).toBeVisible();
  expect(requests).toHaveLength(6);
  expect(requests[5]!.id).not.toBe(requests[0]!.id);
  await expect(message).toHaveValue("");
  await expect(page.getByLabel("Category")).toHaveValue("feedback");
});

test("direct contact, contextual sidebar and privacy-safe defaults", async ({
  page,
}) => {
  await page.goto(origin + "/contact/");
  const category = page.getByLabel("Category");
  await expect(category).toBeEnabled();
  await expect(category).toHaveValue("hello");
  await page.getByRole("button", { name: "Copy email address" }).click();
  await expect(page.getByText("Email copied.")).toBeVisible();
  const direct = page.locator('header a[href^="mailto:"]');
  expect(await direct.getAttribute("href")).toBe(
    "mailto:" + (await direct.textContent()),
  );
  if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
    await page
      .getByRole("textbox", { name: "Message", exact: true })
      .fill("   ");
    await page.getByRole("button", { name: "Send a note" }).click();
    await expect(page.getByText("Please write a message.")).toBeVisible();
  }
  await page.goto(origin + "/epub-reader/");
  await page.locator("aside").getByText("Contact").click();
  await expect(category).toHaveValue("hello");
  await expect(page.getByLabel("Tool (optional)")).toHaveCount(0);
  await expect(page.locator(".crumb")).toContainText("Contact");
  await page.locator("footer").getByText("Feedback").click();
  await expect(category).toHaveValue("feedback");
  await expect(page.locator(".crumb")).toContainText("Contact");
  await page.locator("aside").getByText("Contact").click();
  await expect(category).toHaveValue("hello");
  await page.goto(origin + "/feedback/");
  await expect(page).toHaveURL(origin + "/contact/?reason=feedback");
});

test("an expired challenge preserves the draft and requires fresh verification", async ({
  page,
}) => {
  test.skip(
    !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
    "Requires the CI site key",
  );
  await page.route("https://challenges.cloudflare.com/**", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `window.turnstile={
      render(el,options){
        options.callback("fresh-test-token");
        window.addEventListener("expire-test-challenge",options["expired-callback"],{once:true});
        return "test";
      },
      remove(){}
    }`,
    }),
  );
  await page.goto(origin + "/contact/");
  const submit = page.getByRole("button", { name: "Send a note" });
  const message = page.getByRole("textbox", { name: "Message", exact: true });
  await expect(submit).toBeEnabled();
  await message.fill("A note to keep");
  await page.evaluate(() =>
    window.dispatchEvent(new Event("expire-test-challenge")),
  );
  await expect(submit).toBeDisabled();
  await expect(
    page.getByRole("link", { name: "Send via email" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(submit).toBeEnabled();
  await expect(message).toHaveValue("A note to keep");
});
