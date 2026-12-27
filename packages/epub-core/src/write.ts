import {
  BlobWriter,
  ZipWriter,
  Uint8ArrayReader,
} from "@zip.js/zip.js/index-native.js";
import { requireBook, MiB } from "./archive";
export async function pack(
  files: Map<string, Uint8Array<ArrayBuffer>>,
  signal: AbortSignal,
) {
  const zip = new ZipWriter(new BlobWriter("application/epub+zip"), {
    useWebWorkers: false,
    extendedTimestamp: false,
    dataDescriptor: false,
  });
  requireBook(files.keys().next().value === "mimetype");
  for (const [path, bytes] of files) {
    signal.throwIfAborted();
    await zip.add(path, new Uint8ArrayReader(bytes), {
      signal,
      level: path === "mimetype" ? 0 : undefined,
    });
  }
  const blob = await zip.close();
  requireBook(
    blob.size <= 32 * MiB,
    "Edited book exceeds 32 MiB. Choose a smaller cover.",
  );
  return blob;
}
