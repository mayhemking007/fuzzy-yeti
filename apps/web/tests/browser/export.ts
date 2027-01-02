import type { Page, Locator } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
export const origin = "http://localhost";
const out = resolve("apps/web/out");
export const sample = readFileSync(resolve(out, "the-quiet-peak.epub"));
export async function serve({ page }: { page: Page }) {
  await serveOrigin(page, origin);
}
export async function serveOrigin(page: Page, origin: string) {
  // Serve the actual export from disk and reject all requests outside it.
  await page.context().route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === "blob:" && url.origin === origin)
      return route.continue();
    const path = decodeURIComponent(url.pathname);
    let file = resolve(
      out,
      "." + path + (path.endsWith("/") ? "index.html" : ""),
    );
    if (url.origin !== origin || !file.startsWith(out + sep))
      return route.abort();
    // Next's Windows export can leave the dynamic page segment nested even
    // though the browser requests the flat filename used by the Linux export.
    if (path.endsWith("/__next.$d$slug.__PAGE__.txt") && !existsSync(file))
      file = resolve(dirname(file), "__next.$d$slug", "__PAGE__.txt");
    if (!existsSync(file)) return route.abort();
    await route.fulfill({ path: file });
  });
  await page.goto(origin);
}

export async function openView(page: Page, link: Locator) {
  const popup = page.waitForEvent("popup");
  await link.click();
  const view = await popup;
  const ready = view.locator(".reader,.preview").first();
  const failed = view.getByRole("alert").filter({
    hasText: "The book could not be opened.",
  });
  // The handoff itself allows 30 seconds after the popup starts up.
  await ready.or(failed).first().waitFor({ timeout: 35000 });
  if (await failed.isVisible())
    throw new Error(
      (await failed.textContent()) ?? "Reading tab handoff failed",
    );
  return view;
}
export async function returnFromView(view: Page, name: string) {
  const closed = view.waitForEvent("close", { timeout: 5000 });
  await Promise.all([
    closed,
    view
      .getByLabel(name)
      .click()
      .catch((error) => {
        // Firefox can dispose of the page while Playwright is finishing the click.
        if (!view.isClosed()) throw error;
      }),
  ]);
}
