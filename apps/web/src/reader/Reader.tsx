"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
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
  defaults,
  save,
  fonts,
  appearances,
  type Preferences,
} from "./preferences";
import { template } from "./content";
import { mount, type Location } from "./layout";
import "./reader.css";

export default function Reader({
  file,
  clear,
}: {
  file: File;
  clear: () => void;
}) {
  const [book, setBook] = useState<Book>(),
    [error, fail] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    record("tool_entry");
    record("reader_started");
    const timer = setTimeout(() => {
      controller.abort();
      fail("Opening took too long. Try a smaller book.");
      record("reader_failed");
    }, 20000);
    openBook(file, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setBook(result);
      })
      .catch((reason) => {
        if (!controller.signal.aborted) {
          record("reader_failed");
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
  }, [file]);
  if (!book || error)
    return (
      <section className="notice">
        <h2>{error ? "Unable to open book" : "Opening locally…"}</h2>
        <p role={error ? "alert" : "status"}>
          {error || "Checking the archive on this device."}
        </p>
        <button className="primary" onClick={clear}>
          {error ? "Choose another book" : "Cancel"}
        </button>
      </section>
    );
  return <ReadingDesk book={book} onError={fail} />;
}

function ReadingDesk({
  book,
  onError,
}: {
  book: Book;
  onError: (error: string) => void;
}) {
  const engine = useRef<ReturnType<typeof mount> | null>(null);
  const [prefs, setPrefs] = useState(preferences);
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
        () => storageError(true),
        () => setFocus(false),
      );
      warn(engine.current.omitted);
      record("reader_opened");
    } catch {
      record("reader_failed");
      onError("This edition could not be displayed. Try another book.");
    }
  }
  function change(patch: Partial<Preferences>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    if (!save("settings", next)) storageError(true);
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
  return (
    <div
      className={"reader" + (focus ? " quiet" : "")}
      data-paper={prefs.appearance}
    >
      <div className="readerbar">
        <Link href="/" prefetch={false} aria-label="Back to workshop">
          <ArrowLeft />
          <span>Workshop</span>
        </Link>
        <div className="identity">
          <h2>{book.title}</h2>
          {book.author && <span>{book.author}</span>}
        </div>
        <div className="flex">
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
        <iframe
          title="Reading surface"
          sandbox="allow-same-origin"
          referrerPolicy="no-referrer"
          srcDoc={template}
          onLoad={(e) => ready(e.currentTarget)}
        />
      </div>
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
      <dialog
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
      </dialog>
      <dialog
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
        {(["appearance", "mode"] as const).map((k) => (
          <fieldset key={k}>
            <legend>{k === "mode" ? "Reading mode" : "Appearance"}</legend>
            <div className="choices">
              {(k === "mode" ? ["Pages", "Scroll"] : appearances).map(
                (value) => (
                  <button
                    key={value}
                    aria-pressed={prefs[k] === value}
                    onClick={() => change({ [k]: value })}
                  >
                    {value}
                  </button>
                ),
              )}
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
        })}
        <button className="secondary" onClick={() => change(defaults)}>
          Reset reading settings
        </button>
        <p>
          Preferences and progress stay in this browser when storage is
          available. Reopen the same file to resume. Clear saved data in
          Workshop settings.
        </p>
      </dialog>
    </div>
  );
}
