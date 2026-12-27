import { SaxesParser } from "saxes";
import { requireBook, MiB } from "./archive";

export type ElementNode = {
  name: string;
  attrs: Record<string, string>;
  children: (ElementNode | string)[];
};
export function children(el: ElementNode) {
  return el.children.filter((c): c is ElementNode => typeof c !== "string");
}
export function* find(el: ElementNode, name: string): Generator<ElementNode> {
  for (const child of children(el)) {
    if (child.name === name) yield child;
    yield* find(child, name);
  }
}
export function first(el: ElementNode, name: string) {
  return find(el, name).next().value as ElementNode | undefined;
}
export function label(el?: ElementNode): string {
  return el
    ? el.children
        .map((c) => (typeof c === "string" ? c : label(c)))
        .join("")
        .trim()
        .slice(0, 300)
    : "";
}
// Non-rendering parser. Do not feed untrusted markup to the browser's HTML parser.
export function documents(files: Map<string, Uint8Array>) {
  let nodes = 0,
    size = 0;
  const seen = new Map<string, ElementNode>();
  return (path: string) => {
    const prior = seen.get(path);
    if (prior) return prior;
    const bytes = files.get(path);
    requireBook(
      bytes && bytes.length <= 3 * MiB && (size += bytes.length) <= 12 * MiB,
      "Missing or oversized chapter. Try another edition.",
    );
    const stack: ElementNode[] = [{ name: "root", attrs: {}, children: [] }];
    const parser = new SaxesParser();
    function text(s: string) {
      requireBook(
        ++nodes <= 180000,
        "Too many text fragments in this edition.",
      );
      stack.at(-1)!.children.push(s);
    }
    parser.on("doctype", (d) =>
      requireBook(!d.includes("["), "Custom XML entities are unsupported."),
    );
    parser.on("text", text);
    parser.on("cdata", text);
    parser.on("opentag", (tag) => {
      requireBook(
        ++nodes <= 180000 && stack.length <= 80,
        "The book has too much nested markup.",
      );
      const node = {
        name: tag.name.split(":").pop()!.toLowerCase(),
        attrs: tag.attributes,
        children: [],
      };
      stack.at(-1)!.children.push(node);
      stack.push(node);
    });
    parser.on("closetag", () => {
      stack.pop();
    });
    parser
      .write(new TextDecoder("utf-8", { fatal: true }).decode(bytes))
      .close();
    const root = stack[0];
    seen.set(path, root);
    return root;
  };
}

export function resolvePath(base: string, href: string) {
  try {
    const raw = href.split("#")[0];
    if (!raw) return base;
    const decoded = decodeURIComponent(raw).normalize("NFC");
    if (
      decoded.startsWith("/") ||
      /[\\:?\p{Cc}]/u.test(decoded) ||
      decoded.length > 700
    )
      return;
    const parts = base.split("/").slice(0, -1);
    for (const part of decoded.split("/")) {
      if (part === ".") continue;
      if (!part || (part === ".." && !parts.length)) return;
      if (part === "..") parts.pop();
      else parts.push(part);
    }
    return parts.join("/");
  } catch {
    return;
  }
}
