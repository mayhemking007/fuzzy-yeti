import type { Selection } from "./book";
export function viewFor(slug: string) {
  return slug.endsWith("-reader")
    ? "reader"
    : slug === "ebook-preview"
      ? "preview"
      : slug === "epub-to-kepub"
        ? "converter"
        : "editor";
}
export function workspaceUrl(route: string, source?: Selection["source"]) {
  const [path, query] = route.split("?");
  const slug = path.replace(/^\/+|\/+$/g, "");
  const params = new URLSearchParams({ view: viewFor(slug) });
  if (source) params.set("session", source);
  if (new URLSearchParams(query).get("converted") === "1")
    params.set("converted", "1");
  return "/" + slug + "/?" + params;
}
