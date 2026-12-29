import type { Block, Manuscript } from "@fuzzy-yeti/epub-core/create";
export function chapter(n: number) {
  return {
    id: crypto.randomUUID(),
    title: "Chapter " + n,
    body: { type: "doc", content: [{ type: "paragraph" }] },
  };
}
export type Creation = {
  desk?: "article-to-epub" | "text-to-epub";
  draft: Manuscript;
  active: number;
  past: Manuscript[];
  future: Manuscript[];
  saved: Manuscript;
  failed: boolean;
};
export function blank(): Creation {
  const draft = {
    title: "",
    language: "en",
    description: "",
    author: "",
    source: "",
    chapters: [chapter(1)],
  };
  return {
    draft,
    active: 0,
    past: [],
    future: [],
    saved: draft,
    failed: false,
  };
}
export function history(list: Manuscript[], draft: Manuscript) {
  const keep = [...list, draft].slice(-40);
  // Avoid retaining many large images after deletion or replacement.
  const blobs = new Set<unknown>();
  let bytes = 0;
  function count(value: unknown) {
    if (blobs.has(value)) return;
    if (value instanceof Blob) {
      blobs.add(value);
      bytes += value.size;
    } else if (typeof value === "string" && value.startsWith("data:image/")) {
      blobs.add(value);
      bytes += value.length;
    } else if (value && typeof value === "object") {
      blobs.add(value);
      for (const child of Object.values(value)) count(child);
    }
  }
  for (let i = keep.length - 1; i >= 0; i--) {
    count(keep[i]);
    if (bytes > 40 * 1024 * 1024) return keep.slice(i + 1);
  }
  return keep;
}
export function withinLimits(d: Manuscript) {
  let count = 0,
    bytes = d.cover?.size ?? 0,
    length = 0,
    images = 0;
  function visit(n: Block, depth: number): boolean {
    if (depth > 40 || ++count > 60000) return false;
    if (n.text) length += n.text.length;
    if (n.type === "picture") {
      if (++images > 30) return false;
      const data = String(n.attrs?.src ?? "").split(",")[1] ?? "";
      bytes +=
        Math.floor((data.length * 3) / 4) -
        (data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0);
    }
    return (n.content ?? []).every((child) => visit(child, depth + 1));
  }
  return (
    d.chapters.every((c) => visit(c.body, 0)) &&
    bytes <= 20 * 1024 * 1024 &&
    length <= 3000000
  );
}
