import { type Book, type ElementNode } from "./index";
import { pack } from "./write";
import { requireBook, unpack } from "./archive";
import { documents, find, first, resolvePath } from "./xml";

function hasSpans(body: ElementNode) {
  for (const span of find(body, "span")) {
    if (
      span.attrs.class?.split(/\s+/).includes("koboSpan") &&
      /^kobo\.\d+\.\d+$/.test(span.attrs.id)
    )
      return true;
  }
  return false;
}
export function alreadyConverted(book: Book) {
  return book.sections.some((s) => hasSpans(s.body));
}
export function checkInput(book: Book) {
  const xml = documents(book.files);
  const opf = xml(book.packagePath),
    manifest = first(opf, "manifest");
  requireBook(
    manifest &&
      first(opf, "metadata") &&
      first(opf, "spine") &&
      !book.files.has("META-INF/signatures.xml") &&
      [...find(xml("META-INF/container.xml"), "rootfile")].length === 1,
    "Choose a complete, unsigned single-edition EPUB.",
  );
  let nav = false;
  for (const { attrs } of find(manifest, "item")) {
    const path = attrs.href && resolvePath(book.packagePath, attrs.href);
    requireBook(
      path &&
        book.files.has(path) &&
        book.resources.get(path) === attrs["media-type"],
      "A manifest resource is missing or remote. Choose a complete offline edition.",
    );
    if (
      attrs.properties?.split(/\s+/).includes("nav") ||
      attrs["media-type"] === "application/x-dtbncx+xml"
    ) {
      const doc = xml(path);
      const toc =
        first(doc, "navmap") ??
        [...find(doc, "nav")].find((n) =>
          n.attrs["epub:type"]?.split(/\s+/).includes("toc"),
        );
      requireBook(toc, "This book has an incomplete table of contents.");
      for (const el of find(toc, toc.name === "navmap" ? "content" : "a")) {
        const href = el.attrs.href ?? el.attrs.src;
        const target = href && resolvePath(path, href);
        requireBook(
          target && book.paths.has(target),
          "A contents link points outside the reading order.",
        );
        nav = true;
      }
    }
  }
  requireBook(nav, "A linked table of contents is needed for conversion.");
}
function text(body: ElementNode): string {
  return body.children
    .map((c) => (typeof c === "string" ? c : text(c)))
    .join("");
}
export function verifyConversion(source: Book, result: Book) {
  checkInput(result);
  const issue =
    "The converted copy did not preserve this edition. Try a different EPUB.";
  requireBook(
    result.title === source.title &&
      result.author === source.author &&
      result.language === source.language &&
      result.cover === source.cover &&
      result.sections.length === source.sections.length &&
      JSON.stringify(result.toc) === JSON.stringify(source.toc),
    issue,
  );
  for (const [i, section] of source.sections.entries()) {
    const next = result.sections[i];
    requireBook(
      next.path === section.path &&
        text(next.body).replace(/\s+/g, " ") ===
          text(section.body).replace(/\s+/g, " "),
      issue,
    );
  }
  for (const [path, type] of source.resources) {
    const before = source.files.get(path),
      after = result.files.get(path);
    requireBook(before && after && result.resources.get(path) === type, issue);
    if (type !== "application/xhtml+xml")
      requireBook(
        before.length === after.length &&
          before.every((byte, i) => byte === after[i]),
        issue,
      );
  }
  requireBook(
    alreadyConverted(result),
    "No Kobo reading spans were found. Try a text-based EPUB.",
  );
}
// Kepubify 5.1 adds EPUB 3 attributes even when the package is still EPUB 2.
// Adapt only the generated declarations. Preserve Kobo wrappers, spans and CSS.
export async function compatibleArchive(
  source: Book,
  blob: Blob,
  signal: AbortSignal,
) {
  const version = first(documents(source.files)(source.packagePath), "package")
    ?.attrs.version;
  if (version !== "2.0") return blob;
  const files = await unpack(blob, signal);
  const check = documents(files);
  for (const path of [
    source.packagePath,
    ...Array.from(source.resources)
      .filter(([, type]) => type === "application/xhtml+xml")
      .map(([key]) => key),
  ]) {
    signal.throwIfAborted();
    check(path);
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(
      files.get(path),
    );
    requireBook(
      !/<\?xml-stylesheet\b/i.test(raw),
      "XML stylesheets cannot be converted safely.",
    );
    const doc = new DOMParser().parseFromString(raw, "application/xml");
    requireBook(
      !doc.getElementsByTagNameNS("*", "parsererror").length,
      "Invalid converted XML. Try a different edition.",
    );
    if (path === source.packagePath) {
      for (const item of doc.getElementsByTagNameNS("*", "item")) {
        if (item.getAttribute("properties") === "cover-image")
          item.removeAttribute("properties");
      }
    } else {
      const head = doc.getElementsByTagNameNS("*", "head")[0];
      if (!head) continue;
      for (const node of Array.from(head.children)) {
        if (
          node.localName === "meta" &&
          node.getAttribute("charset")?.toLowerCase() === "utf-8"
        ) {
          node.removeAttribute("charset");
          node.setAttribute("http-equiv", "Content-Type");
          node.setAttribute("content", "application/xhtml+xml; charset=utf-8");
        }
        if (
          node.localName === "style" &&
          node.getAttribute("class") === "kobostylehacks"
        )
          node.removeAttribute("class");
      }
    }
    files.set(
      path,
      new TextEncoder().encode(new XMLSerializer().serializeToString(doc)),
    );
  }
  return pack(files, signal);
}
