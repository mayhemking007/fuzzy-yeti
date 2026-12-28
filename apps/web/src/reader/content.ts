import {
  destination,
  raster,
  resolvePath,
  type Book,
  type ElementNode,
  type Target,
} from "@fuzzy-yeti/epub-core";

// The frame gets only this constant template. Rebuild book nodes one by one;
// no publisher markup, URLs, CSS, class names or handlers are copied.
// Keep neighbouring text out of the viewport when column widths round to fractional pixels.
export const gutter = 18;
export const template = `<!doctype html><html><head>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src blob:; style-src 'unsafe-inline'; font-src 'self' blob:; base-uri 'none'; form-action 'none'">
<style>
@font-face{font-family:Literata;src:url(/literata.woff2)}
*{box-sizing:border-box}
html,body{height:100%;margin:0;overflow:hidden}
body{padding:clamp(10px,4vh,26px) var(--margin);font:var(--size)/var(--spacing) var(--font);overflow-wrap:anywhere}
main{height:100%;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;overflow-anchor:none}
main.pages{column-width:100vw;column-gap:${gutter}px;column-fill:auto;overflow:hidden}
.pages article+article{break-before:column}
article{display:flow-root}
h1,h2,h3,h4,h5,h6{line-height:1.22;letter-spacing:-.025em;font-weight:550;break-after:avoid}
h1{font-size:1.95em;margin:.75em 0 1em}
img{max-width:100%;max-height:72vh;object-fit:contain}
a{color:inherit;text-decoration:underline;text-underline-offset:.18em;cursor:pointer}
p{margin:.8em 0}blockquote{margin-inline:1em;padding-left:1em;border-left:2px solid}
pre{white-space:pre-wrap;overflow-wrap:anywhere}
table{border-collapse:collapse;width:100%;max-width:100%;table-layout:fixed}td,th{border:1px solid;padding:4px}
figure{margin-inline:0}figcaption{font-size:.85em}
</style></head><body><main tabindex="0" aria-label="Book text"></main></body></html>`;
const tags = new Set(
  "p div span section h1 h2 h3 h4 h5 h6 br hr em i b strong small s u del ins ol ul li dl dt dd pre code blockquote q sub sup aside figure figcaption table caption thead tbody tfoot tr th td ruby rt rp abbr".split(
    " ",
  ),
);
const omit = new Set(
  "script style iframe object embed form audio video template link meta head noscript".split(
    " ",
  ),
);
export function populate(
  book: Book,
  doc: Document,
  go: (target: Target) => void,
) {
  const main = doc.querySelector("main")!;
  const urls = new Map<string, string>(),
    anchors = new Map<string, HTMLElement>();
  const articles: HTMLElement[] = [],
    blocks: HTMLElement[] = [],
    starts: number[] = [];
  let pixels = 0,
    omitted = false;
  const dispose = () => {
    urls.forEach((url) => URL.revokeObjectURL(url));
    main.replaceChildren();
  };
  function image(path: string) {
    if (urls.has(path)) return urls.get(path);
    const bytes = book.files.get(path),
      mime = book.resources.get(path);
    if (!bytes || !mime) return;
    const area = raster(bytes, mime);
    if (!area || pixels + area > 24000000) return;
    pixels += area;
    const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    urls.set(path, url);
    return url;
  }
  function append(
    parent: HTMLElement,
    node: ElementNode | string,
    index: number,
  ) {
    if (typeof node === "string") {
      parent.append(node);
      return;
    }
    const { name, attrs } = node;
    if (omit.has(name) || attrs.hidden !== undefined) return;
    const base = book.sections[index].path;
    if (name === "img" || name === "image") {
      const path = resolvePath(
        base,
        attrs.src || attrs["xlink:href"] || attrs.href || "",
      );
      const src = path && image(path);
      if (src) {
        const img = doc.createElement("img");
        img.alt = attrs.alt ?? "";
        img.src = src;
        parent.append(img);
        blocks.push(img);
      } else {
        omitted = true;
        parent.append("[" + (attrs.alt || "Image unavailable") + "]");
      }
      return;
    }
    const target =
      name === "a" && attrs.href
        ? destination(book.paths, base, attrs.href)
        : undefined;
    const el = doc.createElement(target ? "a" : tags.has(name) ? name : "span");
    if (target) {
      el.setAttribute("role", "link");
      el.tabIndex = 0;
      el.onclick = () => go(target);
      el.onkeydown = (e) => {
        if (e.key === "Enter") go(target);
      };
    }
    if (attrs.id) anchors.set(index + "#" + attrs.id, el);
    if (/^(p|h[1-6]|pre|li|blockquote)$/.test(name)) blocks.push(el);
    parent.append(el);
    for (const child of node.children) append(el, child, index);
  }
  try {
    doc.documentElement.lang = book.language || "en";
    if (book.embedded) {
      const url = URL.createObjectURL(book.embedded);
      urls.set("", url);
      const style = doc.createElement("style");
      style.textContent =
        "@font-face{font-family:Publisher;src:url(" + url + ")}";
      doc.head.append(style);
    }
    book.sections.forEach(({ body }, index) => {
      const article = doc.createElement("article");
      article.dataset.chapter = String(index);
      articles.push(article);
      main.append(article);
      const start = blocks.length;
      starts.push(start);
      for (const child of body.children) append(article, child, index);
      if (start === blocks.length) blocks.push(article);
    });
    return { main, anchors, articles, blocks, starts, dispose, omitted };
  } catch (error) {
    dispose();
    throw error;
  }
}
