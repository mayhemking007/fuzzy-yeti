import { type Book, openBook, resolvePath } from "./index";
import { documents } from "./xml";
import { requireBook, BookError, MiB } from "./archive";
import { pack } from "./write";
import { raster } from "./images";

const dc = "http://purl.org/dc/elements/1.1/";
const all = (root: Document | Element, name: string) =>
  Array.from(root.getElementsByTagNameNS("*", name));
const attr = (e: Element, name: string) => e.getAttribute(name) ?? "";
const tokens = (e: Element, name = "properties") =>
  attr(e, name).split(/\s+/).filter(Boolean);
function needed<T>(value: T | undefined | null): T {
  requireBook(
    value,
    "Incomplete publication. Editing is unavailable for this edition.",
  );
  return value;
}
const complex =
  "This table of contents does not map directly to the reading order. Structural changes are disabled.";
// Always mutate fresh XML documents, never the reader model or the input archive.
function publication(book: Book) {
  const files = new Map(book.files),
    path = book.packagePath;
  requireBook(
    !files.has("META-INF/signatures.xml"),
    "Editing signed books would invalidate the signature.",
  );
  const verify = documents(files);
  const parsed = new Map<string, Document>();
  function xml(key: string) {
    const cached = parsed.get(key);
    if (cached) return cached;
    verify(key);
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(
      files.get(key),
    );
    requireBook(
      !/<\?xml-stylesheet\b/i.test(raw),
      "External stylesheets in XML instructions are unsupported.",
    );
    const doc = new DOMParser().parseFromString(raw, "application/xml");
    requireBook(
      !all(doc, "parsererror").length &&
        !all(doc, "base").length &&
        !doc.querySelector("[xml\\:base]"),
      "Unsupported XML or base paths. Try a different edition.",
    );
    parsed.set(key, doc);
    return doc;
  }
  requireBook(
    all(xml("META-INF/container.xml"), "rootfile").length === 1,
    "Multiple renditions cannot be edited safely.",
  );
  const opf = xml(path),
    meta = needed(all(opf, "metadata")[0]),
    manifest = needed(all(opf, "manifest")[0]),
    spine = needed(all(opf, "spine")[0]);
  requireBook(
    ["2.0", "3.0"].includes(attr(opf.documentElement, "version")),
    "Choose an EPUB 2 or EPUB 3 edition.",
  );
  const v3 = attr(opf.documentElement, "version").startsWith("3");
  const items = all(manifest, "item"),
    refs = all(spine, "itemref");
  const fileOf = (item: Element) =>
    needed(resolvePath(path, attr(item, "href")));
  const byPath = new Map(items.map((i) => [fileOf(i), i]));
  requireBook(
    byPath.size === items.length &&
      Array.from(byPath.keys()).every((p) => files.has(p)),
    "Missing, remote or duplicate manifest resources. Cannot edit safely.",
  );
  const navs = items
    .filter(
      (i) =>
        tokens(i).includes("nav") ||
        attr(i, "media-type") === "application/x-dtbncx+xml",
    )
    .map((item) => {
      const key = fileOf(item),
        doc = xml(key),
        ncx = !tokens(item).includes("nav");
      const root = needed(
        ncx
          ? all(doc, "navMap")[0]
          : all(doc, "nav").find((e) => tokens(e, "epub:type").includes("toc")),
      );
      const parent = ncx ? root : needed(all(root, "ol")[0]);
      const rows = Array.from(parent.children).map((row) => {
        const link = all(row, ncx ? "content" : "a")[0];
        const target =
          link && resolvePath(key, attr(link, ncx ? "src" : "href"));
        const label = ncx ? all(row, "text")[0] : link;
        return { row, target, label };
      });
      const flat =
        rows.length === book.sections.length &&
        rows.every(
          ({ row, target, label }, i) =>
            target === book.sections[i].path &&
            label &&
            all(row, ncx ? "content" : "a").length === 1 &&
            !all(row, ncx ? "navPoint" : "ol").length,
        );
      return { key, doc, ncx, parent, rows, flat };
    });
  requireBook(
    navs.length > 0 && navs.some((n) => (v3 ? !n.ncx : n.ncx)),
    "Missing navigation for this EPUB version. Editing is unavailable.",
  );
  const movable =
    navs.length > 0 &&
    navs.every(
      (n) =>
        n.flat &&
        !all(n.doc, "pageTarget").length &&
        !all(n.doc, "navTarget").length,
    ) &&
    refs.every((r) => attr(r, "linear") !== "no");
  const chapters = book.sections.map(({ path, title }) => {
    const entries = navs.map((n) => n.rows.filter((r) => r.target === path));
    const label = entries[0]?.[0]?.label?.textContent?.trim() || title;
    return {
      path,
      label,
      rename:
        entries.length > 0 &&
        entries.every(
          (rows) =>
            rows.length === 1 &&
            rows[0].label &&
            rows[0].label.children.length === 0,
        ),
      remove: movable && !navs.some((n) => n.key === path),
    };
  });
  const field = (name: string) =>
    meta.getElementsByTagNameNS(dc, name)[0] as Element | undefined;
  const value = (name: string) => field(name)?.textContent ?? "";
  const initial = {
    title: value("title"),
    author: value("creator"),
    language: value("language"),
    description: value("description"),
    chapters,
    cover: undefined as Blob | null | undefined,
  };
  return {
    initial,
    files,
    parsed,
    xml,
    opf,
    path,
    field,
    manifest,
    meta,
    refs,
    byPath,
    navs,
    movable,
    v3,
  };
}
export type Draft = ReturnType<typeof publication>["initial"];
export function startEditing(book: Book) {
  const { initial, movable } = publication(book);
  return { initial, movable };
}
export function problem(d: Draft) {
  if (!d.title.trim()) return "Enter a book title.";
  if (!d.language.trim()) return "Enter a language code such as en or fr-CA.";
  try {
    Intl.getCanonicalLocales(d.language.trim());
  } catch {
    return "Use a language code such as en or fr-CA.";
  }
  if (d.chapters.some((c) => !c.label.trim()))
    return "Enter a name for each chapter.";
  if (
    [
      d.title,
      d.author,
      d.description,
      d.language,
      ...d.chapters.map((c) => c.label),
    ].some((s) => /[\p{Cs}\uFFFE\uFFFF]|[^\P{Cc}\n\r\t]/u.test(s))
  )
    return "Remove unsupported characters.";
  return "";
}
function setProps(item: Element, props: string[]) {
  if (props.length) item.setAttribute("properties", props.join(" "));
  else item.removeAttribute("properties");
}
// Retain only the latest validated archive per active source. Reader and preview
// reopen the same bytes, preserving the file fingerprint and reading position.
const latest = new WeakMap<Book, { draft: Draft; kobo: boolean; file: File }>();
export async function editedFile(
  book: Book,
  d: Draft,
  kobo: boolean,
  signal: AbortSignal,
) {
  signal.throwIfAborted();
  const cached = latest.get(book);
  if (cached?.draft === d && cached.kobo === kobo)
    return { file: cached.file, result: await openBook(cached.file, signal) };
  const issue = problem(d);
  requireBook(!issue, issue);
  const {
    initial,
    files,
    xml,
    parsed,
    opf,
    path,
    field,
    manifest,
    meta,
    refs,
    byPath,
    navs,
    movable,
    v3,
  } = publication(book);
  const dirty = new Set([path]);
  const add = (parent: Element, name: string) => {
    const node = opf.createElementNS(parent.namespaceURI, name);
    parent.appendChild(node);
    return node;
  };
  for (const key of ["title", "author", "language", "description"] as const) {
    if (initial[key] === d[key]) continue;
    const name = key === "author" ? "creator" : key;
    const node = field(name) ?? opf.createElementNS(dc, "dc:" + name);
    requireBook(
      !node.children.length,
      "This metadata field contains structured markup and cannot be replaced safely.",
    );
    if (!node.parentNode) meta.appendChild(node);
    node.textContent = d[key].trim();
    if (!node.textContent && !node.id) node.remove();
  }
  if (v3) {
    const modified =
      all(meta, "meta").find(
        (m) =>
          attr(m, "property") === "dcterms:modified" &&
          !m.hasAttribute("refines"),
      ) ?? add(meta, "meta");
    modified.setAttribute("property", "dcterms:modified");
    modified.textContent = new Date().toISOString().slice(0, 19) + "Z";
  }
  if (d.cover !== undefined) {
    const old = book.cover && byPath.get(book.cover);
    const tags = all(meta, "meta").filter((e) => attr(e, "name") === "cover");
    requireBook(
      tags.length <= 1 &&
        (!tags.length || (old && attr(tags[0], "content") === old.id)) &&
        Array.from(byPath.values()).filter((e) =>
          tokens(e).includes("cover-image"),
        ).length <= 1,
      "Conflicting cover declarations. Reset the cover edit.",
    );
    if (old)
      setProps(
        old,
        tokens(old).filter((p) => p !== "cover-image"),
      );
    if (!d.cover) tags[0]?.remove();
    else {
      const bytes = new Uint8Array(await d.cover.arrayBuffer());
      requireBook(
        bytes.length <= 10 * MiB && raster(bytes, d.cover.type),
        "Choose a smaller JPEG or PNG cover.",
      );
      let id = "fy-cover",
        href = "",
        target = "";
      for (let i = 1; ; i++) {
        href = id + (d.cover.type === "image/png" ? ".png" : ".jpg");
        target = needed(resolvePath(path, href));
        if (!files.has(target) && !opf.getElementById(id)) break;
        id = "fy-cover-" + i;
      }
      files.set(target, bytes);
      const item = add(manifest, "item");
      item.setAttribute("id", id);
      item.setAttribute("href", href);
      item.setAttribute("media-type", d.cover.type);
      if (v3) setProps(item, ["cover-image"]);
      if (!v3 || tags.length) {
        const tag = tags[0] ?? add(meta, "meta");
        tag.setAttribute("name", "cover");
        tag.setAttribute("content", id);
      }
    }
  }

  const order = d.chapters.map((c) => book.paths.get(c.path) ?? -1);
  const structural =
    order.length !== refs.length || order.some((v, i) => i !== v);
  requireBook(
    order.length &&
      new Set(order).size === order.length &&
      !order.includes(-1) &&
      (!structural || movable),
    complex,
  );
  const removed = new Set<string>();
  initial.chapters.forEach((chapter, i) => {
    if (order.includes(i)) return;
    requireBook(chapter.remove, complex);
    const item = needed(byPath.get(chapter.path));
    requireBook(
      !item.hasAttribute("media-overlay"),
      "A synchronized audio track depends on this chapter.",
    );
    removed.add(chapter.path);
    item.remove();
    refs[i].remove();
    for (const nav of navs) nav.rows[i].row.remove();
  });
  for (const [position, i] of order.entries()) {
    const c = d.chapters[position],
      original = initial.chapters[i];
    if (structural) needed(refs[i].parentElement).appendChild(refs[i]);
    const renamed = c.label !== original.label;
    if (renamed) {
      requireBook(original.rename, complex);
      const doc = xml(c.path);
      for (const name of ["title", "h1", "h2"]) {
        const matches = all(doc, name).filter(
          (h) => h.textContent.trim() === original.label,
        );
        if (matches.length === 1 && !matches[0].children.length) {
          matches[0].textContent = c.label.trim();
          dirty.add(c.path);
        }
      }
    }
    for (const nav of navs) {
      const row = nav.rows.find((r) => r.target === c.path);
      if (renamed) needed(row?.label).textContent = c.label.trim();
      if (structural) {
        nav.parent.appendChild(needed(row).row);
        if (nav.ncx)
          needed(row).row.setAttribute("playOrder", String(position + 1));
      }
      if (renamed || structural) dirty.add(nav.key);
    }
  }
  for (const nav of navs) {
    if (!nav.ncx) continue;
    const docTitle = all(nav.doc, "docTitle")[0];
    const title = docTitle && all(docTitle, "text")[0];
    if (title && d.title !== initial.title) {
      title.textContent = d.title.trim();
      dirty.add(nav.key);
    }
  }
  for (const key of removed) files.delete(key);
  // Cover artwork may double as an illustration. Discard the old bytes only
  // when every possible reference is understood and no other use remains.
  if (d.cover !== undefined && book.cover) {
    const old = byPath.get(book.cover);
    if (old && unusedArt(old, book.cover, path, xml, byPath, files)) {
      old.remove();
      files.delete(book.cover);
    }
  }
  if (removed.size) {
    // Refuse deletions if a surviving document still needs the chapter.
    const ids = new Set(Array.from(removed, (p) => needed(byPath.get(p)).id));
    for (const [key, item] of byPath) {
      if (!files.has(key)) continue;
      const type = attr(item, "media-type");
      if (/xml|svg|smil|dtbncx/.test(type)) xml(key);
      if (/javascript/.test(type) || tokens(item).includes("scripted"))
        throw new BookError("Scripted books cannot safely lose chapters.");
      if (type === "text/css") {
        const css = new TextDecoder().decode(files.get(key));
        for (const m of css.matchAll(/url\(\s*["']?([^"')\s]+)/gi))
          requireBook(
            !removed.has(resolvePath(key, m[1]) ?? ""),
            "A stylesheet references this chapter.",
          );
      }
    }
    for (const [key, doc] of parsed) {
      if (removed.has(key)) continue;
      for (const el of all(doc, "*")) {
        for (const a of Array.from(el.attributes)) {
          if (
            ["href", "src", "data", "poster", "textref"].includes(a.localName)
          ) {
            const target = resolvePath(key, a.value.trim());
            requireBook(
              !target || !removed.has(target),
              "Another part of the book links to this chapter. Undo its removal.",
            );
          }
          if (
            key === path &&
            [
              "fallback",
              "idref",
              "refines",
              "handler",
              "media-overlay",
            ].includes(a.localName)
          )
            requireBook(
              !ids.has(a.value.replace(/^#/, "")),
              "A package reference depends on this chapter. Undo its removal.",
            );
        }
      }
    }
  }
  for (const key of dirty) {
    const raw = new XMLSerializer().serializeToString(xml(key));
    files.set(key, new TextEncoder().encode(raw));
  }
  signal.throwIfAborted();
  const safe = Array.from(d.title.trim().replace(/[<>:"/\\|?*\p{Cc}]/gu, "_"))
    .slice(0, 100)
    .join("");
  const file = new File(
    [await pack(files, signal)],
    safe + " - Edited" + (kobo ? ".kepub.epub" : ".epub"),
    { type: "application/epub+zip" },
  );
  const result = await openBook(file, signal);
  const check = startEditing(result).initial;
  for (const key of ["title", "author", "description", "language"] as const) {
    requireBook(
      check[key] === (d[key] === initial[key] ? initial[key] : d[key].trim()),
      "Metadata did not round-trip. Check the edited fields.",
    );
  }
  requireBook(
    d.cover === undefined || (d.cover ? !!result.cover : !result.cover),
    "Cover verification failed.",
  );
  requireBook(
    result.sections.length === order.length &&
      result.sections.every((s, i) => s.path === d.chapters[i].path) &&
      (!navs.length ||
        d.chapters.every(
          (c, i) =>
            c.label === initial.chapters[order[i]].label ||
            result.toc.some((t) => t.index === i && t.label === c.label.trim()),
        )),
    "Edited reading order or navigation failed verification.",
  );
  latest.set(book, { draft: d, kobo, file });
  return { file, result };
}
function unusedArt(
  item: Element,
  art: string,
  opf: string,
  xml: (key: string) => Document,
  items: Map<string, Element>,
  files: Book["files"],
) {
  // Keep images when CSS, scripts, embedded styling or other opaque resources
  // could refer to them. A removed declaration still clears the cover.
  for (const key of [opf, ...items.keys()]) {
    if (!files.has(key)) continue;
    const type =
      key === opf
        ? "application/xml"
        : attr(needed(items.get(key)), "media-type");
    if (/^(image\/(png|jpeg|gif|webp)|font\/|audio\/|video\/)/.test(type))
      continue;
    if (!/xml|dtbncx/.test(type)) return false;
    const doc = xml(key);
    for (const el of all(doc, "*")) {
      if (el === item) continue;
      if (["style", "script"].includes(el.localName)) return false;
      for (const a of Array.from(el.attributes)) {
        if (
          ["style", "srcset"].includes(a.localName) ||
          a.value.includes("url(") ||
          a.value.replace(/^#/, "") === item.id
        )
          return false;
        if (resolvePath(key, a.value.trim()) === art) return false;
      }
    }
  }
  return true;
}
