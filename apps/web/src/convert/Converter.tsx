import { useMemo, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { workspaceUrl } from "../workflowNavigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  MonitorSmartphone,
  LockKeyhole,
  Pencil,
} from "lucide-react";
import { BookError, openBook } from "@fuzzy-yeti/epub-core";
import { alreadyConverted, checkInput } from "@fuzzy-yeti/epub-core/conversion";
import type { Selection } from "../book";
import { Workspace, ReadingLink } from "../shell";
import { record } from "../events";
import { convert, type Input } from "./convert";
import "./convert.css";

import { size, useUrl, coverArt } from "../summary";
export default function Converter({ selection }: { selection: Selection }) {
  const { edit, converted, setConverted } = useContext(Workspace);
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
      art(coverArt(book));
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
        record("conversion_completed", "KEPUB");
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
      <Link href="/epub-to-kepub/">← Back to EPUB to KEPUB</Link>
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
                    ? workspaceUrl(selection.creator)
                    : workspaceUrl("edit-epub-metadata", selection.source)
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
                <ReadingLink className="secondary" href="/kepub-reader/">
                  Read book
                </ReadingLink>{" "}
                <ReadingLink href="/ebook-preview/">Device Preview</ReadingLink>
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
                    onClick={() => record("conversion_download", "KEPUB")}
                  >
                    <Download />
                    Download KEPUB
                  </a>
                )}
                <Link
                  className="secondary"
                  href={workspaceUrl(
                    "/ebook-preview/?converted=1",
                    selection.source,
                  )}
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
              ? workspaceUrl(selection.creator)
              : workspaceUrl("edit-epub-metadata", selection.source)
          }
          prefetch={false}
        >
          Return to edits
        </Link>
      )}
      <div className="convert-foot">
        <Link href="/epub-to-kepub/">Choose another book</Link>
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
