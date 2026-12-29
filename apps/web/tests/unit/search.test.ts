import { it, expect } from "vitest";
import {
  matchingPages,
  matches,
  commitSearch,
  tools,
} from "../../src/catalogue";
it("matches names, descriptions, aliases and categories", () => {
  expect(
    matches("KoBo")
      .map((t) => t.id)
      .sort(),
  ).toEqual(["ebook-preview", "epub-to-kepub", "kepub-reader"]);
  for (const [word, id] of [
    ["author", "edit-epub-metadata"],
    ["write", "text-to-epub"],
    ["blog", "article-to-epub"],
    ["cover", "change-epub-cover"],
  ] as const)
    expect(matches(word)[0]?.id).toBe(id);
  expect(new Set(tools.map((t) => t.route)).size).toBe(9);
  expect(matches("missing tool")).toEqual([]);
});
it("keeps the ten newest distinct committed searches", () => {
  let list: string[] = [];
  for (let i = 0; i < 12; i++) list = commitSearch(list, "query " + i);
  expect(list).toHaveLength(10);
  expect(list[9]).toBe("query 2");
  expect(commitSearch(list, "  QUERY 2  ")).toEqual([
    "QUERY 2",
    ...list.slice(0, 9),
  ]);
  expect(commitSearch(list, " ")).toEqual(list);
});

it("finds every information page and respects aliases and punctuation", () => {
  expect(matchingPages("")).toHaveLength(10);
  for (const [query, id] of Object.entries({
    about: "about",
    email: "contact",
    coffee: "support",
    faq: "help",
    "what's new": "changelog",
    bug: "feedback",
    theme: "settings",
    "privacy policy": "privacy",
    terms: "terms",
    licences: "licenses",
  })) {
    expect(matchingPages(query)[0]?.id).toBe(id);
  }
  expect(matchingPages("Kobo")).toEqual([]);
});
