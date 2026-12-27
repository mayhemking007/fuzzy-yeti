import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { convertBlob } from "kepubify";
import { inspect } from "../../src/book";
import {
  checkInput,
  verifyConversion,
  alreadyConverted,
} from "@fuzzy-yeti/epub-core/conversion";
import { openBook } from "@fuzzy-yeti/epub-core";
const signal = new AbortController().signal;
function fixture(name: string) {
  return new File(
    [new Uint8Array(readFileSync("apps/web/tests/fixtures/" + name + ".epub"))],
    name + ".epub",
  );
}
it.each(["two", "three"])(
  "verifies %s with nested navigation or NCX and embedded assets",
  async (name) => {
    const file = fixture(name),
      source = await openBook(file, signal);
    checkInput(source);
    expect(alreadyConverted(source)).toBe(false);
    const result = new File(
      [await convertBlob(file, { dummyTitlepage: false })],
      "copy.kepub.epub",
    );
    await inspect(result);
    const book = await openBook(result, signal);
    verifyConversion(source, book);
    expect(() => verifyConversion(source, source)).toThrow(/Kobo/);
    expect(() => verifyConversion(source, { ...book, title: "wrong" })).toThrow(
      /preserve/,
    );
    expect(() =>
      verifyConversion(source, { ...book, resources: new Map() }),
    ).toThrow();
    expect((await openBook(file, signal)).id).toBe(source.id);
  },
);
it("recognizes Kobo markup regardless of filename", async () => {
  expect(alreadyConverted(await openBook(fixture("kobo.kepub"), signal))).toBe(
    true,
  );
});
it("blocks an incomplete manifest or navigation before conversion", async () => {
  const missing = await openBook(fixture("bare"), signal);
  expect(() => checkInput(missing)).toThrow();
});
