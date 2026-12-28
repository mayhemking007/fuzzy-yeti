import {
  BookOpen,
  Tablet,
  Tags,
  Image as Cover,
  ListTree,
  Newspaper,
  PenLine,
  ArrowLeftRight,
  BookMarked,
} from "lucide-react";
export const groups = ["Read", "Edit", "Create", "Convert"] as const;
const entries = [
  {
    group: "Read",
    id: "epub-reader",
    title: "EPUB Reader",
    keywords: "read ebook font",
    inputs: ["EPUB"],
    Icon: BookOpen,
    detail: "Read an EPUB with adjustable type and spacing.",
  },
  {
    group: "Read",
    id: "kepub-reader",
    title: "KEPUB Reader",
    keywords: "kobo read",
    inputs: ["KEPUB"],
    Icon: BookMarked,
    detail: "Open a Kobo edition on this device.",
  },
  {
    group: "Read",
    id: "ebook-preview",
    title: "Device Preview",
    keywords: "kobo kindle screen grayscale",
    inputs: ["EPUB", "KEPUB"],
    Icon: Tablet,
    detail: "Approximate the layout on different screen sizes.",
  },
  {
    group: "Edit",
    id: "edit-epub-metadata",
    title: "Edit Book Metadata",
    keywords: "author publisher title",
    inputs: ["EPUB", "KEPUB"],
    Icon: Tags,
    detail: "Update the title, author, language and description.",
  },
  {
    group: "Edit",
    id: "change-epub-cover",
    title: "Change Book Cover",
    keywords: "artwork jacket",
    inputs: ["EPUB", "KEPUB"],
    Icon: Cover,
    detail: "Replace or remove the cover of a book.",
  },
  {
    group: "Edit",
    id: "manage-epub-chapters",
    title: "Manage Book Chapters",
    keywords: "contents order rename",
    inputs: ["EPUB", "KEPUB"],
    Icon: ListTree,
    detail: "Rename, remove or reorder chapters.",
  },
  {
    group: "Create",
    id: "article-to-epub",
    title: "Article to EPUB",
    keywords: "blog web url paste",
    inputs: ["URL", "Text"],
    Icon: Newspaper,
    detail: "Paste an article or import a public page.",
  },
  {
    group: "Create",
    id: "text-to-epub",
    title: "Create New EPUB",
    keywords: "write text manuscript",
    inputs: ["Text"],
    Icon: PenLine,
    detail: "Turn your writing into a book.",
  },
  {
    group: "Convert",
    id: "epub-to-kepub",
    title: "EPUB to KEPUB",
    keywords: "kobo convert",
    inputs: ["EPUB"],
    Icon: ArrowLeftRight,
    detail: "Prepare an EPUB for a Kobo reader.",
  },
] as const;
export const tools = entries.map((t) => ({
  ...t,
  route: "/" + t.id,
  processing:
    t.id === "article-to-epub" ? "Local paste · Server import" : "On device",
}));
export function matches(query: string) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return tools
    .map((tool) => {
      const fields = [tool.title, tool.group, tool.keywords, tool.detail].map(
        (s) => s.toLowerCase(),
      );
      const rank = words.map((w) => fields.findIndex((f) => f.includes(w)));
      return {
        tool,
        score: rank.includes(-1) ? Infinity : rank.reduce((a, b) => a + b, 0),
      };
    })
    .filter((t) => isFinite(t.score))
    .sort((a, b) => a.score - b.score)
    .map((t) => t.tool);
}
export function commitSearch(list: string[], query: string) {
  const q = query.trim();
  return q
    ? [q, ...list.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(
        0,
        10,
      )
    : list;
}
export type Tool = (typeof tools)[number];
