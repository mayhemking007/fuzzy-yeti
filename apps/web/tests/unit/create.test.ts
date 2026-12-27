import { expect, it } from "vitest";
import { generate, publicLink, type Block } from "@fuzzy-yeti/epub-core/create";
import { openBook } from "@fuzzy-yeti/epub-core";
import { blank, history, withinLimits } from "../../src/create/draft";
const signal = new AbortController().signal;
const draft = blank().draft;
const story = {
  ...draft,
  title: "A / B",
  author: "<Author>",
  source: "https://example.org/a?q=1&b=2",
  chapters: [
    {
      id: "x",
      title: "A <chapter>",
      body: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "雪 & <test>",
                marks: [
                  { type: "link", attrs: { href: "javascript:alert(1)" } },
                ],
              },
            ],
          },
        ],
      },
    },
  ],
};
it("escapes XML, drops unsafe links and preserves attribution", async () => {
  const file = await generate(story, signal);
  expect(file.name).toBe("A _ B.epub");
  const book = await openBook(file, signal);
  expect(book.toc[0].label).toBe("A <chapter>");
  expect(book.author).toBe("<Author>");
  const html = new TextDecoder().decode(book.files.get("EPUB/ch1.xhtml"));
  expect(html).toContain("雪 &amp; &lt;test&gt;");
  expect(html).toContain('href="https://example.org/a?q=1&amp;b=2"');
  expect(html).not.toContain("javascript");
  expect(new TextDecoder().decode(book.files.get(book.packagePath))).toContain(
    "<dc:source>https://example.org/a?q=1&amp;b=2",
  );
});
it("rejects unresolved artwork, missing titles, invalid language and empty chapters", async () => {
  await expect(generate(draft, signal)).rejects.toThrow(/title/);
  await expect(
    generate({ ...story, language: "not a code" }, signal),
  ).rejects.toThrow(/language/);
  await expect(
    generate({ ...story, chapters: draft.chapters }, signal),
  ).rejects.toThrow(/content/);
  await expect(
    generate(
      {
        ...story,
        chapters: [{ ...story.chapters[0], body: { type: "picture" } }],
      },
      signal,
    ),
  ).rejects.toThrow(/missing images/);
});
it("bounds history and editor input", () => {
  expect(history(Array(55).fill(story), story)).toHaveLength(40);
  let body: Block = { type: "paragraph" };
  for (let i = 0; i < 45; i++) body = { type: "blockquote", content: [body] };
  expect(
    withinLimits({ ...story, chapters: [{ ...story.chapters[0], body }] }),
  ).toBe(false);
  expect(publicLink("https://user:secret@example.org")).toBeUndefined();
  expect(publicLink("/path", "https://example.org/home")).toBe(
    "https://example.org/path",
  );
});
