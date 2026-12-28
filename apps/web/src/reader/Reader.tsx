"use client";
import { Dialog } from "../dialog";
import { Workspace } from "../shell";
import { useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  MonitorSmartphone,
  List,
  Minimize,
  Maximize,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
} from "lucide-react";
import {
  openBook,
  BookError,
  type Book,
  type Target,
} from "@fuzzy-yeti/epub-core";
import { record } from "../events";
import {
  preferences,
  restore,
  defaults,
  save,
  fonts,
  appearances,
  type Preferences,
} from "./preferences";
import { template } from "./content";
import { DevicePreview } from "../preview/DevicePreview";
import { previewFor, type PreviewSession } from "../preview/session";
import { beginning, mount, type Location, type Mark } from "./layout";
import "./reader.css";

const sampleMarks = new WeakMap<File, Mark>();

export default function Reader({
  file: source,
  preview = false,
  clear,
}: {
  file: File;
  preview?: boolean;
  clear: () => void;
}) {
  const { edit, book: selection, converted: output } = useContext(Workspace);
  const requested = useSearchParams().get("converted") === "1";
  const converted = requested && !!output;
  const stale = requested && !output;
  const file = converted ? output : source;
  const format = selection?.format;
  const edited =
    !converted && edit && edit.current !== edit.initial ? edit : undefined;
  const [book, setBook] = useState<Book>(),
    [error, fail] = useState("");
  useEffect(() => {
    if (stale) return;
    const controller = new AbortController();
    if (preview) record("preview_started", format);
    if (!preview) record("reader_started", format);
    const timer = setTimeout(() => {
      controller.abort();
      fail("Opening took too long. Try a smaller book.");
      record(preview ? "preview_failed" : "reader_failed");
    }, 20000);
    const opening = edited
      ? import("@fuzzy-yeti/epub-core/edit").then(
          async ({ editedFile }) =>
            (
              await editedFile(
                edited.source,
                edited.current,
                format === "KEPUB",
                controller.signal,
              )
            ).result,
        )
      : openBook(file, controller.signal);
    opening
      .then((result) => {
        if (!controller.signal.aborted) setBook(result);
      })
      .catch((reason) => {
        if (!controller.signal.aborted) {
          record(preview ? "preview_failed" : "reader_failed");
          fail(
            reason instanceof BookError
              ? reason.message
              : "Could not read this archive. Try a complete, DRM-free EPUB or KEPUB.",
          );
        }
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [file, preview, edited, format, stale]);
  if (stale)
    return (
      <section className="notice">
        <h2>This conversion is no longer available.</h2>
        <Link href="/epub-to-kepub/" className="primary">
          Convert current book
        </Link>
      </section>
    );
  if (!book || error)
    return (
      <section className="notice">
        <h2>{error ? "Unable to open book" : "Opening locally…"}</h2>
        <p role={error ? "alert" : "status"}>
          {error || "Checking the archive on this device."}
        </p>
        {converted ? (
          <Link className="primary" href="/epub-to-kepub/">
            Back to converter
          </Link>
        ) : edited ? (
          <Link className="primary" href="/edit-epub-metadata/">
            Return to edits
          </Link>
        ) : (
          <button className="primary" onClick={clear}>
            {error ? "Choose another book" : "Cancel"}
          </button>
        )}
      </section>
    );
  return (
    <ReadingDesk
      creator={selection?.creator}
      converted={converted}
      original={edited?.source}
      preview={preview ? previewFor(file) : undefined}
      file={file}
      book={book}
      onError={fail}
    />
  );
}

function ReadingDesk({
  creator,
  converted,
  original,
  preview,
  file,
  book,
  onError,
}: {
  creator?: string;
  converted: boolean;
  original?: Book;
  book: Book;
  preview?: PreviewSession;
  file: File;
  onError: (error: string) => void;
}) {
  const sample = useContext(Workspace).book?.source === "sample";
  const engine = useRef<ReturnType<typeof mount> | null>(null);
  const [prefs, setPrefs] = useState(() => preview?.settings ?? preferences());
  const [place, setPlace] = useState<Location>({
    start: true,
    end: true,
    chapter: 0,
    page: 1,
    pages: 1,
    percent: 0,
  });
  const [focus, setFocus] = useState(false),
    [storage, storageError] = useState(false),
    [warning, warn] = useState(false);
  const toc = useRef<HTMLDialogElement>(null),
    settings = useRef<HTMLDialogElement>(null);
  useEffect(() => () => engine.current?.destroy(), []);
  function ready(frame: HTMLIFrameElement) {
    const doc = frame.contentDocument;
    if (!doc?.querySelector("main")) return;
    try {
      engine.current?.destroy();
      engine.current = mount(
        book,
        doc,
        prefs,
        setPlace,
        preview?.mark ??
          (sample
            ? (sampleMarks.get(file) ?? beginning)
            : restore(
                book.id,
                original &&
                  original.sections.length === book.sections.length &&
                  original.sections.every(
                    (c, i) => book.sections[i].path === c.path,
                  )
                  ? restore(original.id, beginning)
                  : beginning,
              )),
        (mark) => {
          if (preview) preview.mark = mark;
          else if (sample) sampleMarks.set(file, mark);
          else if (!save(book.id, mark)) storageError(true);
        },
        () => setFocus(false),
      );
      warn(engine.current.omitted);
      record(preview ? "preview_opened" : "reader_opened");
    } catch {
      record(preview ? "preview_failed" : "reader_failed");
      onError("This edition could not be displayed. Try another book.");
    }
  }
  function change(patch: Partial<Preferences>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    if (preview) preview.settings = next;
    else if (!save("settings", next)) storageError(true);
    engine.current?.apply(next);
  }
  function jump(target: Target) {
    toc.current?.close();
    engine.current?.go(target);
  }
  const chapter = place.chapter;
  const paged = prefs.mode === "Pages";
  const title =
    book.toc.find((t) => t.index === chapter)?.label ||
    book.sections[chapter].title;
  const surface = (
    <iframe
      title="Reading surface"
      sandbox="allow-same-origin"
      referrerPolicy="no-referrer"
      srcDoc={template}
      onLoad={(e) => ready(e.currentTarget)}
    />
  );
  const turns = (
    <div className="turns">
      <button
        aria-label="Previous chapter"
        disabled={!chapter}
        onClick={() => jump({ index: chapter - 1 })}
      >
        <ChevronsLeft />
      </button>
      <button
        aria-label="Previous page"
        disabled={place.start}
        onClick={() => engine.current?.turn(-1)}
      >
        <ChevronLeft />
      </button>
      <div className="progress">
        <span>
          {paged
            ? "Page " + place.page + " of " + place.pages
            : "Chapter " + (chapter + 1) + " of " + book.sections.length}{" "}
          · {place.percent}%
        </span>
        <progress
          aria-label="Reading progress"
          max={100}
          value={place.percent}
        />
      </div>
      <button
        aria-label="Next page"
        disabled={place.end}
        onClick={() => engine.current?.turn(1)}
      >
        <ChevronRight />
      </button>
      <button
        aria-label="Next chapter"
        disabled={chapter >= book.sections.length - 1}
        onClick={() => jump({ index: chapter + 1 })}
      >
        <ChevronsRight />
      </button>
    </div>
  );
  const contents = (
    <Dialog
      className="modal contentsPanel"
      aria-label="Table of contents"
      ref={toc}
    >
      <div className="panelhead">
        <h2>Contents</h2>
        <button
          aria-label="Close contents"
          onClick={() => toc.current?.close()}
        >
          <X />
        </button>
      </div>
      {book.toc.map((target, i) => (
        <button
          className="chapter"
          aria-current={
            chapter === target.index && !target.fragment
              ? "location"
              : undefined
          }
          style={{ paddingLeft: 12 + Math.min(5, target.depth) * 16 }}
          key={i}
          onClick={() => jump(target)}
        >
          {target.label}
        </button>
      ))}
    </Dialog>
  );
  const controls = (
    <>
      {" "}
      {(["appearance", "mode"] as const).map((k) => (
        <fieldset key={k}>
          <legend>{k === "mode" ? "Reading mode" : "Appearance"}</legend>
          <div className="choices">
            {(k === "mode" ? ["Pages", "Scroll"] : appearances).map((value) => (
              <button
                key={value}
                aria-pressed={prefs[k] === value}
                onClick={() => change({ [k]: value })}
              >
                {value}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <label>
        Typeface
        <select
          value={prefs.font}
          onChange={(e) => change({ font: e.target.value })}
        >
          {fonts.map((f) => (
            <option key={f} disabled={f === "Publisher" && !book.embedded}>
              {f}
            </option>
          ))}
        </select>
      </label>
      {(["size", "spacing", "margin"] as const).map((k) => {
        const [min, max, step] = {
          size: [14, 34, 1],
          spacing: [1.2, 2.4, 0.1],
          margin: [2, 18, 1],
        }[k];
        return (
          <label key={k}>
            {
              {
                size: "Font size",
                spacing: "Line spacing",
                margin: "Margins",
              }[k]
            }
            <span>
              {prefs[k]}
              {k === "margin" ? "%" : k === "size" ? " px" : ""}
            </span>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={prefs[k]}
              onChange={(e) => change({ [k]: e.target.valueAsNumber })}
            />
          </label>
        );
      })}{" "}
    </>
  );
  if (preview)
    return (
      <DevicePreview
        creator={creator}
        converted={converted}
        edited={!!original}
        book={book}
        file={file}
        session={preview}
        surface={surface}
        turns={turns}
        contents={contents}
        controls={controls}
        chapter={title}
        openContents={() => toc.current?.showModal()}
        warning={warning}
        reset={() => change(defaults)}
      />
    );
  return (
    <div
      className={"reader" + (focus ? " quiet" : "")}
      data-paper={prefs.appearance}
    >
      <div className="readerbar">
        <Link
          href={
            converted
              ? "/epub-to-kepub/"
              : creator
                ? "/" + creator + "/"
                : original
                  ? "/edit-epub-metadata/"
                  : "/"
          }
          prefetch={false}
          aria-label={
            converted
              ? "Back to converter"
              : creator
                ? "Return to writing"
                : original
                  ? "Return to edits"
                  : "Back to workshop"
          }
        >
          <ArrowLeft />
          <span>
            {converted
              ? "Converter"
              : creator
                ? "Write"
                : original
                  ? "Editor"
                  : "Workshop"}
          </span>
        </Link>
        <div className="identity">
          <h2>{book.title}</h2>
          {book.author && <span>{book.author}</span>}
        </div>
        <div className="flex">
          <Link
            className="to-preview"
            prefetch={false}
            href={converted ? "/ebook-preview/?converted=1" : "/ebook-preview/"}
            aria-label="Device Preview"
            title="Device Preview"
          >
            <MonitorSmartphone />
          </Link>
          <button
            title="Contents"
            aria-label="Contents"
            onClick={() => toc.current?.showModal()}
          >
            <List />
          </button>
          <button
            aria-label="Reading settings"
            title="Reading settings"
            onClick={() => settings.current?.showModal()}
          >
            Aa
          </button>
          <button
            aria-label="Distraction-free mode"
            title="Distraction-free mode"
            onClick={() => setFocus(true)}
          >
            <Maximize />
          </button>
        </div>
      </div>
      {focus && (
        <button
          className="exit"
          aria-label="Exit distraction-free mode"
          onClick={() => setFocus(false)}
        >
          <Minimize />
        </button>
      )}
      {(warning || storage) && (
        <div role="status" className="readerWarning">
          {warning && "Some images could not be displayed. "}
          {storage && "Browser storage unavailable. Progress may not be saved."}
        </div>
      )}
      <div className="leaf">
        <div className="running">{title}</div>
        {surface}
      </div>
      {turns}
      {contents}
      <Dialog
        className="modal options"
        aria-label="Reading settings"
        ref={settings}
      >
        <div className="panelhead">
          <h2>Reading settings</h2>
          <button
            aria-label="Close settings"
            onClick={() => settings.current?.close()}
          >
            <X />
          </button>
        </div>
        {controls}
        <button className="secondary" onClick={() => change(defaults)}>
          Reset reading settings
        </button>
        <p>
          {sample ? (
            "Sample progress is temporary. Reading preferences apply to all books."
          ) : (
            <>
              Preferences and progress stay in this browser when storage is
              available. Reopen the same file to resume. Clear saved data in
              Workshop settings.
            </>
          )}
        </p>
      </Dialog>
    </div>
  );
}
