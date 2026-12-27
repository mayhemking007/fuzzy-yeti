import { unpack, requireBook, BookError, MiB } from "./archive";
import {
  children,
  find,
  first,
  label,
  documents,
  resolvePath,
  type ElementNode,
} from "./xml";
export { BookError, resolvePath };
export { raster, coverPixels } from "./images";
export type { ElementNode };
export type Target = { index: number; fragment?: string };
export type Heading = Target & { label: string; depth: number };
export function destination(
  paths: Map<string, number>,
  base: string,
  href: string,
): Target | undefined {
  const path = resolvePath(base, href);
  const index = path ? paths.get(path) : undefined;
  if (index === undefined) return;
  try {
    return { index, fragment: decodeURIComponent(href.split("#")[1] ?? "") };
  } catch {
    return;
  }
}

function navigation(
  root: ElementNode,
  path: string,
  paths: Map<string, number>,
) {
  const toc: Heading[] = [];
  const nav =
    [...find(root, "nav")].find((n) =>
      n.attrs["epub:type"]?.split(/\s+/).includes("toc"),
    ) ?? first(root, "navmap");
  function visit(el: ElementNode, depth: number) {
    const ncx = el.name === "navpoint";
    const href = ncx
      ? first(el, "content")?.attrs.src
      : el.name === "a"
        ? el.attrs.href
        : null;
    if (href) {
      const target = destination(paths, path, href);
      const title = label(ncx ? first(el, "navlabel") : el);
      if (target && title)
        toc.push({ ...target, label: title, depth: Math.max(0, depth - 1) });
      requireBook(toc.length <= 2000, "Too many navigation entries.");
    }
    for (const child of children(el))
      visit(
        child,
        depth + Number(child.name === "li" || child.name === "navpoint"),
      );
  }
  if (nav) visit(nav, 0);
  return toc;
}

export async function openBook(file: File, signal: AbortSignal) {
  const files = await unpack(file, signal);
  const xml = documents(files);
  const packagePath = first(xml("META-INF/container.xml"), "rootfile")?.attrs[
    "full-path"
  ];
  requireBook(packagePath);
  const opf = xml(packagePath);
  const meta = first(opf, "metadata"),
    manifest = first(opf, "manifest"),
    spine = first(opf, "spine");
  requireBook(manifest && spine);
  requireBook(
    ![...find(opf, "meta")].some(
      (m) =>
        m.attrs.property === "rendition:layout" && label(m) === "pre-paginated",
    ),
    "Fixed-layout books are unsupported. Choose a reflowable edition.",
  );
  const items = new Map<
    string,
    { path: string; type: string; props: string[] }
  >();
  const resources = new Map<string, string>();
  for (const { attrs } of find(manifest, "item")) {
    const path = attrs.href && resolvePath(packagePath, attrs.href);
    if (!path || !attrs.id) continue;
    requireBook(!items.has(attrs.id));
    const type = attrs["media-type"];
    items.set(attrs.id, {
      path,
      type,
      props: (attrs.properties ?? "").split(/\s+/),
    });
    resources.set(path, type);
  }
  const paths = new Map<string, number>();
  const sections = [...find(spine, "itemref")].map(({ attrs }, index) => {
    const item = items.get(attrs.idref);
    requireBook(
      index < 500 &&
        item &&
        item.type === "application/xhtml+xml" &&
        !paths.has(item.path),
      "Unsupported or incomplete reading order. Choose a reflowable EPUB with up to 500 chapters.",
    );
    paths.set(item.path, index);
    const doc = xml(item.path),
      body = first(doc, "body");
    requireBook(body);
    return {
      path: item.path,
      body,
      title:
        label(first(body, "h1") ?? first(doc, "title")) ||
        "Chapter " + (index + 1),
    };
  });
  requireBook(sections.length);
  const values = Array.from(items.values());
  const nav =
    values.find((i) => i.props.includes("nav")) ??
    items.get(spine.attrs.toc) ??
    values.find((i) => i.type === "application/x-dtbncx+xml");
  const toc =
    nav && files.has(nav.path)
      ? navigation(xml(nav.path), nav.path, paths)
      : [];
  if (!toc.length)
    sections.forEach(({ title }, index) =>
      toc.push({ label: title, index, depth: 0 }),
    );
  const coverId = [...find(opf, "meta")].find((m) => m.attrs.name === "cover")
    ?.attrs.content;
  const cover =
    values.find((i) => i.props.includes("cover-image"))?.path ??
    (coverId ? items.get(coverId)?.path : undefined);
  const title = (meta && label(first(meta, "title"))) || "Untitled book";
  const author = meta ? label(first(meta, "creator")) : "";
  const language = meta ? label(first(meta, "language")) : "";
  const font = values.find(
    (i) => i.type === "font/woff2" || i.path.toLowerCase().endsWith(".woff2"),
  );
  const data = font && files.get(font.path);
  const embedded =
    data &&
    data.length >= 48 &&
    data.length <= 2 * MiB &&
    new DataView(data.buffer).getUint32(0) === 0x774f4632 &&
    new DataView(data.buffer).getUint32(16) <= 6 * MiB
      ? new Blob([data], { type: "font/woff2" })
      : undefined;
  signal.throwIfAborted();
  const digest = await crypto.subtle.digest(
    "SHA-256",
    await file.arrayBuffer(),
  );
  const id = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return {
    id,
    packagePath,
    title,
    author,
    language,
    cover,
    embedded,
    sections,
    paths,
    toc,
    files,
    resources,
  };
}
export type Book = Awaited<ReturnType<typeof openBook>>;
