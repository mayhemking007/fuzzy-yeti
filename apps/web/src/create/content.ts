import { Node, Mark } from "@tiptap/core";
import { BookError, raster } from "@fuzzy-yeti/epub-core";
import { publicLink } from "@fuzzy-yeti/epub-core/create";
import { prepareCover } from "../editor/cover";
export const notes = ["sup", "sub"].map((name) =>
  Mark.create({
    name,
    parseHTML: () => [{ tag: name }],
    renderHTML: () => [name, {}, 0],
  }),
);
export const Picture = Node.create({
  name: "picture",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      src: { default: "" },
      alt: { default: "" },
      caption: { default: "" },
      remote: { default: "" },
    };
  },
  parseHTML() {
    return [
      {
        tag: "figure[data-picture]",
        getAttrs: (el) => ({
          src: el.dataset.local ?? "",
          remote: el.dataset.remote ?? "",
          alt: el.dataset.alt ?? "",
          caption: el.dataset.caption ?? "",
        }),
      },
    ];
  },
  renderHTML({ node }) {
    const { src, alt, caption } = node.attrs;
    return [
      "figure",
      { "data-picture": "" },
      src && /^data:image\/(jpeg|png);base64,/.test(src)
        ? ["img", { src, alt }]
        : ["strong", {}, "Image pending · replace or omit below"],
      ["figcaption", {}, caption || alt || ""],
    ];
  },
});
export async function imageData(file: File) {
  const blob = await prepareCover(file);
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new BookError("Choose another image."));
    reader.readAsDataURL(blob);
  });
}
function embedded(src: string) {
  const m = /^data:image\/(jpeg|png);base64,([a-z0-9+/=]+)$/i.exec(src);
  if (!m) return "";
  try {
    return raster(
      Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0)),
      "image/" + m[1],
    )
      ? src
      : "";
  } catch {
    return "";
  }
}
const allowed = new Set(
  "p br hr h1 h2 h3 h4 h5 h6 sup sub blockquote em strong u b i s del pre code ul ol li a table tr th td tbody thead tfoot".split(
    " ",
  ),
);
// Template contents are inert. Only reconstructed semantic nodes reach ProseMirror.
export function cleanHTML(html: string, base = "") {
  if (html.length > 5 * 1024 * 1024)
    throw new BookError("Paste a smaller section at a time.");
  const template = document.createElement("template");
  template.innerHTML = html;
  const output = document.createElement("div");
  let count = 0,
    images = 0;
  function copy(node: ChildNode, parent: HTMLElement, depth: number) {
    if (depth > 40 || ++count > 30000)
      throw new BookError(
        "This selection is too complex. Paste a shorter section.",
      );
    if (node.nodeType === 3) {
      parent.append(node.textContent ?? "");
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as HTMLElement;
    let tag = el.localName;
    if (
      el.namespaceURI !== "http://www.w3.org/1999/xhtml" ||
      /^(script|style|link|meta|title|noscript|iframe|object|embed|video|audio|form|input|button|nav|footer|template|canvas|base)$/.test(
        tag,
      ) ||
      el.hidden ||
      el.getAttribute("aria-hidden") === "true" ||
      /(^|\s)(advertisement|ads?|tracking|sponsored)(\s|$)/i.test(el.className)
    )
      return;
    if (tag === "img") {
      if (
        ["height", "width"].some((k) =>
          /^[01]$/.test(el.getAttribute(k) ?? "-"),
        )
      )
        return;
      if (++images > 30)
        throw new BookError("Import up to 30 images at a time.");
      const src = el.getAttribute("src") ?? "";
      const fig = document.createElement("figure");
      fig.dataset.picture = "";
      fig.dataset.alt = (el.getAttribute("alt") ?? "").slice(0, 500);
      fig.dataset.caption =
        el
          .closest("figure")
          ?.querySelector("figcaption")
          ?.textContent?.trim()
          .slice(0, 1000) ?? "";
      fig.dataset.local = embedded(src);
      fig.dataset.remote = src ? (publicLink(src, base) ?? "") : "";
      parent.append(fig);
      return;
    }
    if (tag === "figcaption" && el.closest("figure")?.querySelector("img"))
      return;
    if (
      [
        "div",
        "article",
        "section",
        "figure",
        "aside",
        "header",
        "main",
      ].includes(tag)
    )
      tag = "div";
    const rawLink = el.getAttribute("href");
    const href = tag === "a" && rawLink ? publicLink(rawLink, base) : undefined;
    const target =
      (tag === "div" || allowed.has(tag)) && (tag !== "a" || href)
        ? document.createElement(tag)
        : parent;
    if (href) target.setAttribute("href", href);
    if (tag === "td" || tag === "th")
      for (const k of ["colspan", "rowspan"]) {
        const value = Number(el.getAttribute(k));
        if (Number.isInteger(value) && value > 1 && value <= 30)
          target.setAttribute(k, String(value));
      }
    if (tag === "ol" && /^\d{1,6}$/.test(el.getAttribute("start") ?? ""))
      target.setAttribute("start", el.getAttribute("start")!);
    if (target !== parent) parent.append(target);
    let inner = target;
    if (["span", "b", "p"].includes(tag)) {
      for (const [format, match] of [
        ["strong", /bold|[6-9]00/.test(el.style.fontWeight)],
        ["em", el.style.fontStyle === "italic"],
        ["u", el.style.textDecoration.includes("underline")],
      ] as const) {
        if (match) {
          const mark = document.createElement(format);
          inner.append(mark);
          inner = mark;
        }
      }
    }
    for (const child of el.childNodes) copy(child, inner, depth + 1);
  }
  for (const child of template.content.childNodes) copy(child, output, 0);
  return output.innerHTML;
}
export async function drawCover(title: string, author: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1800;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#203e34";
  c.fillRect(0, 0, 1200, 1800);
  c.strokeStyle = "#dcb781";
  c.lineWidth = 3;
  for (const inset of [55, 69])
    c.strokeRect(inset, inset, 1200 - 2 * inset, 1800 - 2 * inset);
  c.textAlign = "center";
  c.fillStyle = "#f8edd3";
  c.font = "italic 90px Georgia, serif";
  c.fillText("❧", 600, 382);
  c.font = "104px Georgia, serif";
  const lines = [""];
  for (const word of title.trim().split(/\s+/)) {
    const next = (lines.at(-1) + " " + word).trim();
    if (lines.at(-1) && c.measureText(next).width > 960) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  const step = Math.min(130, 810 / lines.length);
  c.font = Math.floor(step * 0.8) + "px Georgia, serif";
  lines.forEach((line, i) =>
    c.fillText(line, 600, 880 + (i - (lines.length - 1) / 2) * step, 960),
  );
  c.fillStyle = "#dcb781";
  c.fillRect(488, 1350, 224, 3);
  c.font = "52px Georgia, serif";
  c.fillText(author, 600, 1500, 950);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new BookError("Could not create the cover.")),
      "image/jpeg",
      0.93,
    ),
  );
}
