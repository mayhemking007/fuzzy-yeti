import { useEffect, useState } from "react";
import { BookError, raster, type Book } from "@fuzzy-yeti/epub-core";
export function size(bytes: number) {
  return bytes < 1048576
    ? Math.ceil(bytes / 1024) + " KiB"
    : (bytes / 1048576).toFixed(1) + " MiB";
}
export function useUrl(blob?: Blob) {
  const [url, set] = useState("");
  useEffect(() => {
    if (!blob) {
      set("");
      return;
    }
    const href = URL.createObjectURL(blob);
    set(href);
    return () => URL.revokeObjectURL(href);
  }, [blob]);
  return url;
}

export function coverArt(book: Book) {
  if (book.cover) {
    const bytes = book.files.get(book.cover),
      type = book.resources.get(book.cover);
    if (bytes && type && raster(bytes, type))
      return new Blob([bytes], { type });
  }
}
export async function summary(file: File, signal: AbortSignal) {
  const { openBook } = await import("@fuzzy-yeti/epub-core");
  const book = await openBook(file, signal).catch((e) => {
    throw e instanceof BookError
      ? e
      : new Error(
          "Could not read this book. Try a complete, DRM-free EPUB or KEPUB.",
        );
  });
  const { alreadyConverted, checkInput } =
    await import("@fuzzy-yeti/epub-core/conversion");
  let convertible = !alreadyConverted(book);
  try {
    checkInput(book);
  } catch {
    convertible = false;
  }
  return {
    title: book.title,
    author: book.author,
    cover: coverArt(book),
    convertible,
  };
}
