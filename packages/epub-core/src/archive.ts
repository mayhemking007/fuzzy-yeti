import {
  BlobReader,
  ZipReader,
  type FileEntry,
} from "@zip.js/zip.js/index-native.js";

export const MiB = 1024 * 1024;
export class BookError extends Error {}
export function requireBook(
  ok: unknown,
  message = "The book structure is incomplete. Try a different copy.",
): asserts ok {
  if (!ok) throw new BookError(message);
}

export async function unpack(file: Blob, signal: AbortSignal) {
  requireBook(file.size <= 32 * MiB, "Choose a book under 32 MiB.");
  const reader = new ZipReader(new BlobReader(file), {
    strictness: "strict",
    checkAmbiguity: true,
    useWebWorkers: false,
    checkOverlappingEntry: true,
    checkCrc32: true,
    signal,
  });
  const entries: FileEntry[] = [];
  let declared = 0,
    count = 0;
  const paths = new Set<string>();
  const limit =
    "Book exceeds the reading limits (2,000 entries, 12 MiB per entry, 96 MiB expanded).";
  try {
    for await (const entry of reader.getEntriesGenerator()) {
      signal.throwIfAborted();
      requireBook(++count <= 2000, limit);
      const name = entry.filename.normalize("NFC");
      const path = entry.directory ? name.replace(/\/$/, "") : name;
      requireBook(
        path.length <= 700 &&
          !/[\\:\p{Cc}]/u.test(path) &&
          !path.split("/").some((s) => !s || s === "." || s === "..") &&
          !paths.has(path),
        "Unsafe or duplicate archive path. Choose a different book.",
      );
      paths.add(path);
      requireBook(
        !entry.encrypted && path.toLowerCase() !== "meta-inf/encryption.xml",
        "Encrypted resources are unsupported. Choose a DRM-free book.",
      );
      requireBook(
        entry.uncompressedSize <= 12 * MiB &&
          (declared += entry.uncompressedSize) <= 96 * MiB,
        limit,
      );
      if (!entry.directory) entries.push(entry);
    }
    requireBook(
      entries[0]?.filename === "mimetype" && entries[0].compressionMethod === 0,
    );
    const files = new Map<string, Uint8Array<ArrayBuffer>>();
    let total = 0;
    for (const entry of entries) {
      signal.throwIfAborted();
      const data = new Uint8Array(entry.uncompressedSize);
      let position = 0;
      await entry.getData(
        new WritableStream<Uint8Array>({
          write(chunk) {
            signal.throwIfAborted();
            requireBook(
              position + chunk.length <= data.length &&
                (total += chunk.length) <= 96 * MiB,
              limit,
            );
            data.set(chunk, position);
            position += chunk.length;
          },
        }),
        { signal },
      );
      requireBook(position === data.length);
      files.set(entry.filename.normalize("NFC"), data);
    }
    requireBook(
      new TextDecoder().decode(files.get("mimetype")) ===
        "application/epub+zip",
    );
    return files;
  } finally {
    await reader.close();
  }
}
