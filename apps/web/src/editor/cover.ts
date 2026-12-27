import { BookError, coverPixels, raster } from "@fuzzy-yeti/epub-core";
export async function prepareCover(file: File) {
  const message =
    "Choose a static JPEG or PNG up to 10 MiB, 25 megapixels and 8,192 pixels per side.";
  if (file.size > 10 * 1024 * 1024) throw new BookError(message);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pixels = coverPixels(bytes, file.type);
  if (!pixels) throw new BookError(message);
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new BookError(
      "Could not decode that image. Choose another JPEG or PNG.",
    );
  });
  try {
    if (bitmap.width * bitmap.height !== pixels) throw new BookError(message);
    if (pixels <= 8000000) return file;
    const canvas = document.createElement("canvas");
    const scale = Math.sqrt(8000000 / pixels);
    canvas.width = Math.floor(bitmap.width * scale);
    canvas.height = Math.floor(bitmap.height * scale);
    canvas
      .getContext("2d")!
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, file.type, 0.92),
    );
    if (
      !blob ||
      blob.size > 10 * 1024 * 1024 ||
      !raster(new Uint8Array(await blob.arrayBuffer()), blob.type)
    )
      throw new BookError(
        "Could not resize this cover. Choose a smaller image.",
      );
    return blob;
  } finally {
    bitmap.close();
  }
}
