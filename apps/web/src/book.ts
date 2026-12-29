export type Selection = {
  source: "upload" | "sample" | "generated";
  creator?: string;
  readingTab?: boolean;
  summary?: Awaited<ReturnType<typeof import("./summary").summary>>;
  file: File;
  format: "EPUB" | "KEPUB";
};
// Preliminary signature check only. Never inflate entries or interpret book markup here.
export async function inspect(file: File): Promise<Selection> {
  const name = file.name.toLowerCase();
  if (file.size > 32 * 1024 * 1024)
    throw new Error("Choose a book up to 32 MiB.");
  if (!/\.(kepub|epub)$/.test(name))
    throw new Error("Choose an EPUB or KEPUB file.");
  const head = new DataView(await file.slice(0, 58).arrayBuffer());
  const text = (start: number, size: number) =>
    new TextDecoder().decode(new Uint8Array(head.buffer, start, size));
  if (
    head.byteLength !== 58 ||
    head.getUint32(0, true) !== 0x04034b50 ||
    head.getUint16(26, true) !== 8 ||
    text(30, 8) !== "mimetype" ||
    head.getUint16(8, true) !== 0 ||
    head.getUint16(28, true) !== 0 ||
    text(38, 20) !== "application/epub+zip"
  )
    throw new Error(
      "Missing the standard EPUB header. Try another copy of the book.",
    );
  if (head.getUint16(6, true) & 1)
    throw new Error(
      "Choose a DRM-free book. Encrypted entries are unsupported.",
    );
  const end = new DataView(await file.slice(-65557).arrayBuffer());
  for (let i = end.byteLength - 22; i >= 0; i--) {
    if (
      end.getUint32(i, true) !== 0x06054b50 ||
      i + 22 + end.getUint16(i + 20, true) !== end.byteLength
    )
      continue;
    const size = end.getUint32(i + 12, true),
      offset = end.getUint32(i + 16, true);
    if (
      end.getUint16(i + 10, true) >= 3 &&
      offset >= 58 &&
      size >= 138 &&
      offset + size === file.size - end.byteLength + i
    )
      return {
        source: "upload",
        file,
        format: /\.kepub(\.epub)?$/.test(name) ? "KEPUB" : "EPUB",
      };
  }
  throw new Error(
    "This archive looks incomplete or unsupported. Try a fresh copy.",
  );
}
