import { BookError, openBook, type Book } from "@fuzzy-yeti/epub-core";
import {
  verifyConversion,
  compatibleArchive,
} from "@fuzzy-yeti/epub-core/conversion";
import { inspect } from "../book";
export type Input = { file: File; book: Book };

function runWorker(
  file: File,
  signal: AbortSignal,
  stage: (s: string) => void,
) {
  signal.throwIfAborted();
  const worker = new Worker("/convert.worker.js", { type: "module" });
  return new Promise<Blob>((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    worker.onerror = (e) => {
      e.preventDefault();
      reject(
        new BookError(
          "Could not load the local converter. Retry or use a browser with WebAssembly and workers enabled.",
        ),
      );
    };
    worker.onmessageerror = () =>
      reject(new BookError("Conversion stopped. Try a smaller EPUB."));
    worker.onmessage = ({ data }) => {
      if (data.blob instanceof Blob) resolve(data.blob);
      else if (typeof data.percent === "number")
        stage("Converting · " + data.percent + "%");
      else
        reject(
          new BookError(
            data.error === "already"
              ? "This book is already a KEPUB. Open it in the reader."
              : "Conversion could not finish safely. Retry or choose a different DRM-free edition.",
          ),
        );
    };
    worker.postMessage(file);
  }).finally(() => worker.terminate());
}
export async function convert(
  { file, book }: Input,
  signal: AbortSignal,
  stage: (s: string) => void,
) {
  stage("Loading local converter…");
  const blob = await runWorker(file, signal, stage);
  signal.throwIfAborted();
  stage("Checking the converted copy…");
  const title = Array.from(
    book.title.trim().replace(/[<>:"/\\|?*\p{Cc}]/gu, "_"),
  )
    .slice(0, 100)
    .join("");
  const output = new File(
    [await compatibleArchive(book, blob, signal)],
    title + ".kepub.epub",
    {
      type: "application/epub+zip",
    },
  );
  await inspect(output);
  const result = await openBook(output, signal);
  verifyConversion(book, result);
  signal.throwIfAborted();
  return output;
}
