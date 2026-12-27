import type { Page } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { resolve, sep } from "node:path";
export const origin = "http://localhost";
const out = resolve("apps/web/out");
export const sample = readFileSync(resolve(out, "the-quiet-peak.epub"));
export async function serve({ page }: { page: Page }) {
  // Serve the actual export from disk and reject all requests outside it.
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === "blob:" && url.origin === origin)
      return route.continue();
    const path = decodeURIComponent(url.pathname);
    const file = resolve(
      out,
      "." + path + (path.endsWith("/") ? "index.html" : ""),
    );
    if (
      url.origin !== origin ||
      !file.startsWith(out + sep) ||
      !existsSync(file)
    )
      return route.abort();
    await route.fulfill({ path: file });
  });
  await page.goto(origin);
}
