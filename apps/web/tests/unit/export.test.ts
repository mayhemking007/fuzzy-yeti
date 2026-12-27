import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import { pack } from "../../../../packages/epub-core/src/write";
import { openBook } from "@fuzzy-yeti/epub-core";
import { inspect } from "../../src/book";
it.each(["two", "three", "kobo.kepub"])(
  "repackages %s without changing any entry",
  async (name) => {
    const source = new File(
      [
        new Uint8Array(
          readFileSync("apps/web/tests/fixtures/" + name + ".epub"),
        ),
      ],
      name + ".epub",
    );
    const signal = new AbortController().signal;
    const book = await openBook(source, signal);
    const copy = new File([await pack(book.files, signal)], source.name);
    await inspect(copy);
    expect((await openBook(copy, signal)).files).toEqual(book.files);
  },
);
