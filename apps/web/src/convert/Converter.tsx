import { useMemo, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  MonitorSmartphone,
  LockKeyhole,
  Pencil,
} from "lucide-react";
import { BookError, openBook, raster } from "@fuzzy-yeti/epub-core";
import { alreadyConverted, checkInput } from "@fuzzy-yeti/epub-core/conversion";
import type { Selection } from "../book";
import { Workspace } from "../shell";
import { record } from "../events";
import { convert, type Input } from "./convert";
import "./convert.css";

function size(bytes: number) {
  return bytes < 1048576
    ? Math.ceil(bytes / 1024) + " KiB"
    : (bytes / 1048576).toFixed(1) + " MiB";
}
function useUrl(blob?: Blob) {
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

export default function Converter({ selection }: { selection: Selection }) {
  const { edit, setBook, converted, setConverted } = useContext(Workspace);
  const edited = edit && edit.current !== edit.initial ? edit : undefined;
  const [input, ready] = useState<Input>(),
    [cover, art] = useState<Blob>(),
    [problem, fail] = useState(""),
    [status, stage] = useState(""),
    [notice, tell] = useState("");
  const task = useRef<AbortController | null>(null);
  const download = useUrl(converted),
    picture = useUrl(cover);
  const already = useMemo(
    () =>
      selection.format === "KEPUB" || (!!input && alreadyConverted(input.book)),
    [selection, input],
  );
  useEffect(() => {
    record("tool_entry");
    const controller = new AbortController(),
      signal = controller.signal;
    const timer = setTimeout(() => {
      controller.abort();
      fail("Opening took too long. Try a smaller book.");
    }, 20000);
    async function prepare() {
      const draft =
        edited && selection.format === "EPUB"
          ? await import("@fuzzy-yeti/epub-core/edit").then((m) =>
              m.editedFile(edited.source, edited.current, false, signal),
            )
          : undefined;
      const book = draft?.result ?? (await openBook(selection.file, signal));
      if (signal.aborted) return;
      if (selection.format !== "KEPUB" && !alreadyConverted(book))
        checkInput(book);
      if (book.cover) {
        const bytes = book.files.get(book.cover),
          type = book.resources.get(book.cover);
        if (bytes && type && raster(bytes, type))
          art(new Blob([bytes], { type }));
      }
      ready({ book, file: draft?.file ?? selection.file });
    }
    prepare()
      .catch((e) => {
        if (!signal.aborted)
          fail(
            e instanceof BookError
              ? e.message
              : "Cannot open this book. Choose another complete DRM-free EPUB.",
          );
      })
      .finally(() => clearTimeout(timer));
    return () => {
      controller.abort();
      clearTimeout(timer);
      task.current?.abort();
    };
  }, [selection, edited]);
  async function start() {
    if (task.current || !input || already) return;
    fail("");
    tell("");
    const controller = new AbortController();
    task.current = controller;
    record("conversion_started");
    const timer = setTimeout(() => controller.abort("timeout"), 60000);
    try {
      const output = await convert(input, controller.signal, stage);
      if (!controller.signal.aborted) {
        setConverted(output);
        record("conversion_completed");
      }
    } catch (e) {
      if (controller.signal.reason === "timeout")
        fail("Conversion timed out after one minute. Try a smaller EPUB.");
      else if (controller.signal.aborted) {
        record("conversion_cancelled");
        tell("Cancelled. Your source is unchanged.");
        return;
      } else
        fail(
          e instanceof BookError
            ? e.message
            : "Could not verify the converted book. Retry or choose a smaller, complete EPUB.",
        );
      record("conversion_failed");
    } finally {
      clearTimeout(timer);
      task.current = null;
      stage("");
    }
  }
  return (
    <section className="converter">
      <div className="eyebrow">Kobo edition</div>
      <h1>EPUB to KEPUB</h1>
      <p className="intro">
        Prepare a separate copy for your Kobo. Your original stays unchanged.
      </p>
      {!input && !problem && <p role="status">Checking your book…</p>}
      {input && (
        <div className="conversion">
          <div className="source">
            {picture ? (
              <img src={picture} alt="Book cover" />
            ) : (
              <div className="noart">
                <BookOpen />
              </div>
            )}
            <div>
              <div className="eyebrow">
                {edited && !already ? "Edited copy" : "Selected book"}
              </div>
              <h2>{input.book.title}</h2>
              <p>{input.book.author}</p>
              <p>
                {already ? "KEPUB" : "EPUB"} · {size(input.file.size)}
              </p>
              <Link
                href={
                  selection.creator
                    ? "/" + selection.creator + "/"
                    : "/edit-epub-metadata/"
                }
                prefetch={false}
              >
                <Pencil />
                Edit book
              </Link>
            </div>
          </div>
          <div className="convert-actions">
            {already ? (
              <>
                <h2>Already a KEPUB</h2>
                <p>You can open this book directly.</p>
                <Link
                  className="secondary"
                  href="/kepub-reader/"
                  prefetch={false}
                >
                  Read book
                </Link>{" "}
                <Link href="/ebook-preview/" prefetch={false}>
                  Device preview
                </Link>
              </>
            ) : converted ? (
              <>
                <h2 role="status">
                  <CheckCircle2 />
                  Conversion complete
                </h2>
                <p>
                  {converted.name} · {size(converted.size)}
                </p>
                {download && (
                  <a
                    className="primary"
                    href={download}
                    download={converted.name}
                    onClick={() => record("conversion_download")}
                  >
                    <Download />
                    Download KEPUB
                  </a>
                )}
                <Link
                  className="secondary"
                  href="/ebook-preview/?converted=1"
                  prefetch={false}
                >
                  <MonitorSmartphone />
                  Preview on Kobo
                </Link>
                <p>
                  Approximate preview. Physical Kobo verification is pending.
                </p>
              </>
            ) : (
              <>
                <h2>
                  EPUB <ArrowRight /> KEPUB
                </h2>
                <p>
                  <LockKeyhole /> Converted on this device
                </p>
                <div role="status">{status || notice}</div>
                {status ? (
                  <button
                    className="secondary"
                    onClick={() => task.current?.abort()}
                  >
                    Cancel conversion
                  </button>
                ) : (
                  <button className="primary" onClick={() => void start()}>
                    {problem ? "Retry conversion" : "Convert to KEPUB"}
                    <ArrowRight />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
      {problem && (
        <p role="alert" className="error">
          {problem}
        </p>
      )}
      {edited && !input && (
        <Link
          href={
            selection.creator
              ? "/" + selection.creator + "/"
              : "/edit-epub-metadata/"
          }
          prefetch={false}
        >
          Return to edits
        </Link>
      )}
      <div className="convert-foot">
        <button disabled={!!status} onClick={() => setBook(null)}>
          Choose another book
        </button>
        <small>
          Local conversion with{" "}
          <a href="/kepubify/LICENSE.txt" target="_blank" rel="noreferrer">
            Kepubify
          </a>
        </small>
      </div>
    </section>
  );
}
