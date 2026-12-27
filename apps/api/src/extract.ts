import { parentPort, workerData } from "node:worker_threads";
import { JSDOM, VirtualConsole } from "jsdom";
import { Readability } from "@mozilla/readability";

const tags = new Set(
  "div p h1 h2 h3 h4 h5 h6 br hr blockquote ul ol li b strong i em u s code pre table th td tr thead tbody tfoot figure figcaption a img span sup sub".split(
    " ",
  ),
);
function link(raw: string | null, base: string) {
  if (!raw) return;
  try {
    const url = new URL(raw, base);
    if (
      /^https?:$/.test(url.protocol) &&
      !url.username &&
      !url.password &&
      url.href.length <= 4096
    )
      return url.href;
  } catch {
    return;
  }
}
export function extract(bytes: Uint8Array, url: string, charset?: string) {
  // No script execution or subresource loading. Do not relay parser logs.
  const dom = new JSDOM(Buffer.from(bytes), {
    url,
    contentType: charset ? "text/html; charset=" + charset : "text/html",
    virtualConsole: new VirtualConsole(),
  });
  try {
    const doc = dom.window.document;
    if (doc.getElementsByTagName("*").length > 30000)
      return { error: "TOO_LARGE" };
    doc
      .querySelectorAll(
        "script,style,base,iframe,object,embed,form,nav,footer,template,noscript,[hidden],[aria-hidden=true],.advertisement,.ads,.tracking",
      )
      .forEach((n) => n.remove());
    const article = new Readability(doc, {
      charThreshold: 100,
      maxElemsToParse: 30000,
      serializer: (el) => el,
    }).parse();
    if (!article?.content || !article.textContent?.trim())
      return { error: "CONTENT_NOT_FOUND" };
    const images: string[] = [];
    let count = 0;
    function safe(node: Node, root: HTMLElement, depth: number) {
      if (++count > 30000 || depth > 40) throw new RangeError();
      if (node.nodeType === 3) {
        root.append(node.textContent ?? "");
        return;
      }
      if (node.nodeType !== 1) return;
      const el = node as HTMLElement,
        tag = el.localName;
      if (
        el.namespaceURI !== "http://www.w3.org/1999/xhtml" ||
        ["script", "style", "iframe", "object", "embed"].includes(tag)
      )
        return;
      const dest = tags.has(tag) ? doc.createElement(tag) : root;
      if (tag === "img") {
        if (
          ["width", "height"].some((k) =>
            /^[01]$/.test(el.getAttribute(k) ?? "-"),
          )
        )
          return;
        const src = link(el.getAttribute("src"), url);
        if (src && images.length < 30) {
          dest.setAttribute("src", src);
          images.push(src);
        }
        dest.setAttribute("alt", (el.getAttribute("alt") ?? "").slice(0, 500));
      }
      if (tag === "a") {
        const href = link(el.getAttribute("href"), url);
        if (href) dest.setAttribute("href", href);
      }
      if (["td", "th"].includes(tag))
        for (const key of ["rowspan", "colspan"]) {
          const value = Number(el.getAttribute(key));
          if (Number.isInteger(value) && value > 1 && value <= 30)
            dest.setAttribute(key, String(value));
        }
      if (dest !== root) root.append(dest);
      for (const child of el.childNodes) safe(child, dest, depth + 1);
    }
    const output = doc.createElement("div");
    safe(article.content, output, 0);
    const content = output.innerHTML;
    if (content.length > 5 * 1024 * 1024) return { error: "TOO_LARGE" };
    return {
      data: {
        title: article.title?.trim().slice(0, 200) || "Imported article",
        author: article.byline?.trim().slice(0, 200) ?? "",
        published: article.publishedTime ?? null,
        content,
        images,
        source: url,
      },
    };
  } finally {
    dom.window.close();
  }
}
if (parentPort && workerData?.article) {
  try {
    parentPort.postMessage(
      extract(workerData.bytes, workerData.url, workerData.charset),
    );
  } catch (e) {
    parentPort.postMessage({
      error: e instanceof RangeError ? "TOO_LARGE" : "CONTENT_NOT_FOUND",
    });
  }
}
