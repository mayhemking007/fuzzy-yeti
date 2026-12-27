import { BookError, openBook } from "./index";
import { requireBook, MiB } from "./archive";
import { raster } from "./images";
import { pack } from "./write";

export type Block = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  content?: Block[];
};
export type Chapter = { id: string; title: string; body: Block };
export type Manuscript = {
  title: string;
  author: string;
  description: string;
  language: string;
  source: string;
  chapters: Chapter[];
  cover?: Blob;
};
export function publicLink(raw: string, base?: string) {
  try {
    const url = new URL(raw, base || undefined);
    if (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      url.href.length <= 4096
    )
      return url.href;
  } catch {
    return;
  }
}
function escape(s: string) {
  return s
    .replace(/[\p{Cs}\uFFFE\uFFFF]|[^\P{Cc}\r\n\t]/gu, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
const tags: Record<string, string> = {
  paragraph: "p",
  blockquote: "blockquote",
  bulletList: "ul",
  orderedList: "ol",
  listItem: "li",
  tableRow: "tr",
  tableCell: "td",
  tableHeader: "th",
};
const marks: Record<string, string> = {
  sup: "sup",
  sub: "sub",
  bold: "strong",
  italic: "em",
  underline: "u",
  strike: "s",
  code: "code",
};
export async function generate(d: Manuscript, signal: AbortSignal) {
  const title = escape(d.title.trim()),
    lang = escape(d.language.trim());
  requireBook(
    title && d.title.length <= 200,
    "Enter a book title up to 200 characters.",
  );
  try {
    Intl.getCanonicalLocales(lang);
  } catch {
    throw new BookError("Enter a language code such as en or fr-CA.");
  }
  requireBook(
    d.chapters.length && d.chapters.length <= 500,
    "Use 1 to 500 chapters.",
  );
  const source = d.source.trim() ? publicLink(d.source.trim()) : undefined;
  requireBook(!d.source.trim() || source, "Correct or clear the source URL.");
  const files = new Map<string, Uint8Array<ArrayBuffer>>();
  const enc = new TextEncoder();
  let xmlSize = 0,
    images = 0,
    total = 0,
    nodes = 0;
  function add(path: string, body: string) {
    const data = enc.encode(body);
    requireBook(
      data.length <= 3 * MiB && (xmlSize += data.length) <= 12 * MiB,
      "This chapter or book is too large. Split or shorten the text.",
    );
    files.set(path, data);
  }
  add("mimetype", "application/epub+zip");
  add(
    "META-INF/container.xml",
    '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="EPUB/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
  );
  const manifest = [
    '<item id="toc" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
    '<item id="style" href="book.css" media-type="text/css"/>',
  ];
  const spine: string[] = [],
    toc: string[] = [];
  add(
    "EPUB/book.css",
    "body{line-height:1.5}img{max-width:100%;height:auto}figure{margin:1em 0}figcaption{font-size:.9em}pre{white-space:pre-wrap}table{border-collapse:collapse}th,td{border:1px solid;padding:.25em}",
  );
  function image(data: Uint8Array<ArrayBuffer>, type: string, cover = false) {
    requireBook(
      raster(data, type),
      "Replace the unreadable image with a static JPEG or PNG.",
    );
    requireBook(
      data.length <= 10 * MiB && (total += data.length) <= 20 * MiB,
      "Images including the cover must total at most 20 MiB.",
    );
    const id = cover ? "cover" : "img" + ++images;
    const path = "images/" + id + (type === "image/png" ? ".png" : ".jpg");
    files.set("EPUB/" + path, data);
    manifest.push(
      '<item id="' +
        id +
        '" href="' +
        path +
        '" media-type="' +
        type +
        '"' +
        (cover ? ' properties="cover-image"' : "") +
        "/>",
    );
    return path;
  }
  if (d.cover)
    image(new Uint8Array(await d.cover.arrayBuffer()), d.cover.type, true);
  function render(n: Block, depth = 0): string {
    requireBook(
      ++nodes <= 60000 && depth <= 40,
      "Too much nested formatting. Simplify the text.",
    );
    const a = n.attrs ?? {},
      type = n.type ?? "";
    if (type === "text") {
      let result = escape(n.text ?? "");
      for (const mark of n.marks ?? []) {
        if (mark.type === "link") {
          const href = publicLink(String(mark.attrs?.href));
          if (href)
            result = '<a href="' + escape(href) + '">' + result + "</a>";
        } else if (Object.hasOwn(marks, mark.type)) {
          const tag = marks[mark.type];
          result = "<" + tag + ">" + result + "</" + tag + ">";
        }
      }
      return result;
    }
    if (type === "picture") {
      const match = /^data:(image\/(?:jpeg|png));base64,([a-z0-9+/=]+)$/i.exec(
        String(a.src),
      );
      requireBook(match, "Replace or omit missing images before exporting.");
      const path = image(
        Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0)),
        match[1],
      );
      return (
        '<figure><img src="' +
        path +
        '" alt="' +
        escape(String(a.alt || "")) +
        '"/>' +
        (a.caption
          ? "<figcaption>" + escape(String(a.caption)) + "</figcaption>"
          : "") +
        "</figure>"
      );
    }
    const body = (n.content ?? []).map((c) => render(c, depth + 1)).join("");
    switch (type) {
      case "doc":
        return body;
      case "hardBreak":
        return "<br/>";
      case "horizontalRule":
        return "<hr/>";
      case "codeBlock":
        return "<pre><code>" + body + "</code></pre>";
      case "table":
        return "<table><tbody>" + body + "</tbody></table>";
    }
    const tag =
      type === "heading" && /^[1-6]$/.test(String(a.level))
        ? "h" + a.level
        : Object.hasOwn(tags, type)
          ? tags[type]
          : undefined;
    requireBook(tag, "Unsupported formatting. Simplify this chapter.");
    let attrs = "";
    if (tag === "td" || tag === "th")
      for (const key of ["colspan", "rowspan"])
        if (
          Number.isInteger(a[key]) &&
          Number(a[key]) > 1 &&
          Number(a[key]) <= 100
        )
          attrs += " " + key + '="' + a[key] + '"';
    if (tag === "ol" && Number.isSafeInteger(a.start) && Number(a.start) > 1)
      attrs += ' start="' + a.start + '"';
    return "<" + tag + attrs + ">" + body + "</" + tag + ">";
  }
  function page(name: string, body: string) {
    return (
      '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="' +
      lang +
      '" xml:lang="' +
      lang +
      '"><head><title>' +
      name +
      '</title><link rel="stylesheet" href="book.css" type="text/css"/></head><body>' +
      body +
      "</body></html>"
    );
  }
  for (const [i, c] of d.chapters.entries()) {
    signal.throwIfAborted();
    const id = "ch" + (i + 1),
      name = escape(c.title.trim());
    requireBook(name, "Give chapter " + (i + 1) + " a title.");
    const content = render(c.body);
    requireBook(
      content.includes("<img ") || content.replace(/<[^>]+>/g, "").trim(),
      "Add some content to chapter " + (i + 1) + ".",
    );
    const attribution =
      source && i === d.chapters.length - 1
        ? '<p>Source: <a href="' +
          escape(source) +
          '">' +
          escape(source) +
          "</a></p>"
        : "";
    add(
      "EPUB/" + id + ".xhtml",
      page(name, "<h1>" + name + "</h1>" + content + attribution),
    );
    manifest.push(
      '<item id="' +
        id +
        '" href="' +
        id +
        '.xhtml" media-type="application/xhtml+xml"/>',
    );
    spine.push('<itemref idref="' + id + '"/>');
    toc.push('<li><a href="' + id + '.xhtml">' + name + "</a></li>");
  }
  add(
    "EPUB/nav.xhtml",
    page(
      "Contents",
      '<nav epub:type="toc"><h1>Contents</h1><ol>' +
        toc.join("") +
        "</ol></nav>",
    ),
  );
  const metadata = [
    ["title", d.title],
    ["creator", d.author],
    ["language", d.language],
    ["description", d.description],
    ["source", source ?? ""],
  ]
    .filter(([, v]) => v.trim())
    .map(
      ([key, v]) => "<dc:" + key + ">" + escape(v.trim()) + "</dc:" + key + ">",
    )
    .join("");
  add(
    "EPUB/package.opf",
    '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">urn:uuid:' +
      crypto.randomUUID() +
      "</dc:identifier>" +
      metadata +
      '<meta property="dcterms:modified">' +
      new Date().toISOString().slice(0, 19) +
      "Z</meta></metadata><manifest>" +
      manifest.join("") +
      "</manifest><spine>" +
      spine.join("") +
      "</spine></package>",
  );
  const file = new File(
    [await pack(files, signal)],
    Array.from(d.title.trim().replace(/[<>:"/\\|?*\p{Cc}]/gu, "_"))
      .slice(0, 100)
      .join("") + ".epub",
    { type: "application/epub+zip" },
  );
  const result = await openBook(file, signal);
  requireBook(
    result.sections.length === d.chapters.length &&
      result.toc.length === d.chapters.length,
    "Navigation did not pass verification.",
  );
  return file;
}
