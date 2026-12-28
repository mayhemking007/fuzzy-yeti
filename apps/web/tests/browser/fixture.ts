import { sample } from "./export";
import { pack } from "../../../../packages/epub-core/src/write";
import { openBook } from "@fuzzy-yeti/epub-core";
const signal = new AbortController().signal;
export async function fixture(
  two: boolean,
  linked = false,
  kobo = false,
  passage = "",
) {
  const id = "urn:uuid:bca63796-6637-4739-b68c-56ea4becf59d";
  const files = new Map<string, Uint8Array<ArrayBuffer>>();
  function add(path: string, body: string) {
    files.set(path, new TextEncoder().encode(body));
  }
  add("mimetype", "application/epub+zip");
  add(
    "META-INF/container.xml",
    '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="O/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
  );
  const names = ["Pine", "Oak", "Ash"];
  const page = (title: string, body: string) =>
    '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="en"><head><title>' +
    title +
    "</title></head><body>" +
    body +
    "</body></html>";
  const nav = two ? "nav.ncx" : "nav.xhtml";
  add(
    "O/package.opf",
    `<package xmlns="http://www.idpf.org/2007/opf" version="${two ? 2 : 3}.0" unique-identifier="uid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">${id}</dc:identifier><dc:title>Forest</dc:title><dc:language>en</dc:language><dc:rights>CC0</dc:rights>${two ? "" : '<meta property="dcterms:modified">2026-01-01T00:00:00Z</meta>'}<meta name="cover" content="art"/></metadata><manifest><item id="art" href="a.jpg" media-type="image/jpeg"/><item id="toc" href="${nav}" ${two ? 'media-type="application/x-dtbncx+xml"' : 'media-type="application/xhtml+xml" properties="nav"'}/>${names.map((n) => '<item id="' + n + '" href="' + n + '.xhtml" media-type="application/xhtml+xml"/>').join("")}</manifest><spine${two ? ' toc="toc"' : ""}>${names.map((n) => '<itemref idref="' + n + '"/>').join("")}</spine></package>`,
  );
  const book = await openBook(
    new File([new Uint8Array(sample)], "sample.epub"),
    signal,
  );
  files.set("O/a.jpg", book.files.get("cover.jpg")!);
  for (const n of names)
    add(
      "O/" + n + ".xhtml",
      page(
        n,
        "<h1>" +
          n +
          '</h1><p><img src="a.jpg" alt="Mountain"/>' +
          (kobo ? '<span class="koboSpan" id="kobo.1.1">Leaf</span>' : "Leaf") +
          (linked ? '<a href="Oak.xhtml">See Oak</a>' : "") +
          "</p>" +
          (passage && n === "Pine" ? "<p>" + passage + "</p>" : ""),
      ),
    );
  add(
    "O/" + nav,
    two
      ? `<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${id}"/><meta name="dtb:depth" content="1"/><meta name="dtb:totalPageCount" content="0"/><meta name="dtb:maxPageNumber" content="0"/></head><docTitle><text>Forest</text></docTitle><navMap>${names.map((n, i) => '<navPoint id="' + n + '" playOrder="' + (i + 1) + '"><navLabel><text>' + n + '</text></navLabel><content src="' + n + '.xhtml"/></navPoint>').join("")}</navMap></ncx>`
      : page(
          "Contents",
          '<nav epub:type="toc"><ol>' +
            names
              .map((n) => '<li><a href="' + n + '.xhtml">' + n + "</a></li>")
              .join("") +
            "</ol></nav>",
        ),
  );
  return {
    name: kobo ? "trees.kepub.epub" : "trees.epub",
    mimeType: "application/epub+zip",
    buffer: Buffer.from(await (await pack(files, signal)).arrayBuffer()),
  };
}
