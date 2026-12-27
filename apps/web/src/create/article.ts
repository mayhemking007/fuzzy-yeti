import { BookError } from "@fuzzy-yeti/epub-core";
import { publicLink } from "@fuzzy-yeti/epub-core/create";
import { durationSince, record } from "../events";

async function request(
  path: "extract" | "image",
  url: string,
  signal: AbortSignal,
) {
  const base =
    process.env.NEXT_PUBLIC_API_ORIGIN ??
    (["localhost", "127.0.0.1"].includes(location.hostname)
      ? "http://127.0.0.1:4000"
      : "");
  const start = performance.now();
  record("server_retrieval");
  const response = await fetch(base + "/api/v1/articles/" + path, {
    method: "POST",
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(18000)]),
  })
    .finally(() => durationSince(start))
    .catch(() => {
      throw new BookError("The import service is unavailable or timed out.");
    });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    if (path === "extract")
      record(
        response.status === 504
          ? "article_timeout"
          : response.status === 413
            ? "article_size_limit"
            : response.status === 429
              ? "article_rate_limit"
              : response.status === 400
                ? "article_invalid_url"
                : ["ACCESS_DENIED", "AUTH_REQUIRED"].includes(
                      error?.error?.code,
                    )
                  ? "article_access_error"
                  : response.status === 422
                    ? "article_unreadable"
                    : "article_upstream_error",
      );
    throw new BookError(
      typeof error?.error?.message === "string"
        ? error.error.message
        : "The server could not retrieve that resource.",
    );
  }
  return response;
}
export async function articleData(url: string, signal: AbortSignal) {
  if (!publicLink(url))
    throw new BookError("Enter a full public HTTP or HTTPS URL.");
  const response = await request("extract", url, signal);
  const { data } = await response.json();
  if (!data || typeof data.content !== "string" || !data.content.trim())
    throw new BookError("No readable article was found.");
  return {
    title: String(data.title || "Imported article").slice(0, 200),
    author: String(data.author || "").slice(0, 200),
    content: data.content as string,
    source: publicLink(data.source) || url,
  };
}
export async function retrieveImage(url: string, signal: AbortSignal) {
  record("image_requested");
  const response = await request("image", url, signal);
  const blob = await response.blob();
  if (blob.size > 5 * 1024 * 1024)
    throw new BookError("The image exceeds 5 MiB. Replace or omit it.");
  return new File([blob], "article-image", { type: blob.type });
}
