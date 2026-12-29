import { toolNames } from "../../api/src/contactFields";
import { pages } from "./pages";
import {
  FileText,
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
    title: toolNames["epub-reader"],
    sampleAction: "Read sample",
    related: ["ebook-preview", "edit-epub-metadata", "kepub-reader"],
    keywords: "read ebook font",
    inputs: ["EPUB"],
    Icon: BookOpen,
    detail: "Read an EPUB with adjustable type and spacing.",
  },
  {
    group: "Read",
    id: "kepub-reader",
    title: toolNames["kepub-reader"],
    sampleAction: "Read sample",
    related: ["epub-reader", "epub-to-kepub", "ebook-preview"],
    keywords: "kobo read",
    inputs: ["KEPUB"],
    Icon: BookMarked,
    detail: "Read a Kobo edition in your browser.",
  },
  {
    group: "Read",
    id: "ebook-preview",
    title: toolNames["ebook-preview"],
    sampleAction: "Preview sample",
    related: ["epub-reader", "kepub-reader", "change-epub-cover"],
    keywords: "kobo kindle screen grayscale",
    inputs: ["EPUB", "KEPUB"],
    Icon: Tablet,
    detail: "Approximate the layout on different screen sizes.",
  },
  {
    group: "Edit",
    id: "edit-epub-metadata",
    title: toolNames["edit-epub-metadata"],
    sampleAction: "Edit sample metadata",
    related: ["change-epub-cover", "manage-epub-chapters", "epub-reader"],
    keywords: "author publisher title",
    inputs: ["EPUB", "KEPUB"],
    Icon: Tags,
    detail: "Update the title, author, language and description.",
  },
  {
    group: "Edit",
    id: "change-epub-cover",
    title: toolNames["change-epub-cover"],
    sampleAction: "Change sample cover",
    related: ["ebook-preview", "edit-epub-metadata", "text-to-epub"],
    keywords: "artwork jacket",
    inputs: ["EPUB", "KEPUB"],
    Icon: Cover,
    detail: "Inspect, upload, generate or remove a cover.",
  },
  {
    group: "Edit",
    id: "manage-epub-chapters",
    title: toolNames["manage-epub-chapters"],
    sampleAction: "Manage sample chapters",
    related: ["epub-reader", "edit-epub-metadata", "ebook-preview"],
    keywords: "contents order rename",
    inputs: ["EPUB", "KEPUB"],
    Icon: ListTree,
    detail: "Rename, remove or reorder chapters.",
  },
  {
    group: "Create",
    id: "article-to-epub",
    title: toolNames["article-to-epub"],
    sampleAction: undefined,
    related: ["text-to-epub", "ebook-preview", "epub-reader"],
    keywords: "blog web url paste",
    inputs: ["URL", "Text"],
    Icon: Newspaper,
    detail: "Paste an article or import a public page.",
  },
  {
    group: "Create",
    id: "text-to-epub",
    title: toolNames["text-to-epub"],
    sampleAction: undefined,
    related: [
      "epub-reader",
      "change-epub-cover",
      "ebook-preview",
      "article-to-epub",
    ],
    keywords: "write text manuscript",
    inputs: ["Text"],
    Icon: PenLine,
    detail: "Turn your writing into a book.",
  },
  {
    group: "Convert",
    id: "epub-to-kepub",
    title: toolNames["epub-to-kepub"],
    sampleAction: "Convert sample",
    related: ["kepub-reader", "ebook-preview", "epub-reader"],
    keywords: "kobo convert",
    inputs: ["EPUB"],
    Icon: ArrowLeftRight,
    detail: "Prepare an EPUB for a Kobo reader.",
  },
] as const;
export const tools = entries.map((t) => ({
  ...t,
  route: "/" + t.id,
  seoDescription:
    t.detail + " Work with ebooks in Fuzzy Yeti’s browser workshop.",
  processing:
    t.id === "article-to-epub" ? "Local paste · Server import" : "On device",
}));
const pageKeywords = {
  about: "story principles",
  contact:
    "hello book recommendation collaboration sponsorship partnerships email",
  support: "donate donation coffee share",
  help: "questions faq",
  changelog: "whats new updates releases",
  feedback: "bug report feature suggestion",
  settings: "preferences theme",
  privacy: "data",
  terms: "legal",
  licenses: "licences credits",
} satisfies Record<Exclude<keyof typeof pages, "" | "tools">, string>;
const destinations = Object.entries(pageKeywords).map(([id, keywords]) => {
  const [title, detail] = pages[id as keyof typeof pageKeywords];
  return {
    id,
    keywords,
    title,
    detail,
    Icon: FileText,
    group: "Pages",
    route: id === "feedback" ? "/contact/?reason=feedback" : "/" + id,
  };
});
export function matches(
  query: string,
  items: readonly (Tool | (typeof destinations)[number])[] = tools,
) {
  const words = query.trim().toLowerCase().replace(/[’']/g, "").split(/\s+/);
  return items
    .map((tool) => {
      const fields = [tool.title, tool.group, tool.keywords, tool.detail].map(
        (s) => s.toLowerCase().replace(/[’']/g, ""),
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
export function matchingPages(query: string) {
  return matches(query, destinations);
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
