import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import { inspect } from "../../src/book";
import { clearEvents, record, eventCounts } from "../../src/events";
const bytes = new Uint8Array(
  readFileSync(new URL("../../public/the-quiet-peak.epub", import.meta.url)),
);
it.each([".kepub", ".kepub.epub", ".EPUB"])(
  "recognizes the filename hint %s",
  async (ext) => {
    const file = new File([bytes], "test" + ext);
    const result = await inspect(file);
    expect(result.format).toBe(ext === ".EPUB" ? "EPUB" : "KEPUB");
    expect(result.file).toBe(file);
  },
);
it("rejects unsupported and truncated files", async () => {
  await expect(inspect(new File([bytes], "book.zip"))).rejects.toThrow(
    /Choose/,
  );
  await expect(
    inspect(new File([bytes.slice(0, -1)], "book.epub")),
  ).rejects.toThrow(/incomplete/);
  await expect(inspect(new File(["text"], "book.epub"))).rejects.toThrow(
    /header/,
  );
});
it("counts only allowed events and supports clearing", () => {
  record("tool_entry");
  // @ts-expect-error simulate a caller outside strict TypeScript
  record("secret.epub");
  expect(eventCounts()).toEqual({ tool_entry: 1 });
  clearEvents();
  expect(eventCounts()).toEqual({});
});
