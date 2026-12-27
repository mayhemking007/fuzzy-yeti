import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import { openBook, resolvePath, raster } from "@fuzzy-yeti/epub-core";
it("falls back to the spine when metadata and navigation are missing", async () => {
  const b = await load("bare");
  expect(b.title).toBe("Untitled book");
  expect(b.toc.map((t) => t.label)).toEqual(["First snow", "The reply"]);
});
it.each([
  ["protected", /encrypted/i],
  ["large", /limits/],
  ["deep", /nested/],
] as const)("rejects %s before rendering", async (name, message) => {
  await expect(load(name)).rejects.toThrow(message);
});

function load(name: string, replace?: [string, string]) {
  const bytes = readFileSync(
    new URL("../fixtures/" + name + ".epub", import.meta.url),
  );
  const input = replace
    ? Buffer.from(bytes.toString("latin1").replaceAll(...replace), "latin1")
    : bytes;
  return openBook(
    new File([new Uint8Array(input)], "book.epub"),
    new AbortController().signal,
  );
}
it.each(["two", "three", "kobo.kepub"])(
  "resolves real spine and navigation for %s",
  async (name) => {
    const b = await load(name);
    expect(b.title).toBe("Winter Letters");
    expect(b.sections.map((section) => section.path)).toEqual([
      "Press/text/one.xhtml",
      "Press/text/two.xhtml",
    ]);
    expect(b.toc.map((t) => t.label)).toEqual(
      name === "two" ? ["Frost", "Thaw"] : ["Frost", "Hill", "Thaw"],
    );
    if (name !== "two")
      expect(b.toc[1]).toMatchObject({ depth: 1, fragment: "hill", index: 0 });
    expect(b.cover).toBe("Press/dot.png");
    expect(raster(b.files.get(b.cover!)!, "image/png")).toBe(1);
    expect(b.embedded).toBeDefined();
  },
);
it("rejects traversal and duplicate entries", async () => {
  await expect(
    load("three", ["Press/dot.png", "../xy/dot.png"]),
  ).rejects.toThrow();
  await expect(load("three", ["two.xhtml", "one.xhtml"])).rejects.toThrow();
});
it("bounds resource resolution", () => {
  expect(resolvePath("a/b/c", "../image.png")).toBe("a/image.png");
  for (const path of [
    "../../outside",
    "//example.com",
    "https://example.com",
    "%2fprivate",
    "%2e%2e/../x",
    "x\\y",
  ])
    expect(resolvePath("a/c", path)).toBeUndefined();
});
it("rejects forged expanded sizes before allocating", async () => {
  const bytes = readFileSync(
    new URL("../fixtures/three.epub", import.meta.url),
  );
  bytes.writeUInt32LE(
    14 * 1024 * 1024,
    bytes.indexOf(Buffer.from([80, 75, 1, 2])) + 24,
  );
  await expect(
    openBook(
      new File([new Uint8Array(bytes)], "big.epub"),
      new AbortController().signal,
    ),
  ).rejects.toThrow();
});
