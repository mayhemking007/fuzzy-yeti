"use client";
import { useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  FolderOpen,
  LockKeyhole,
  BookCheck,
  X,
  BookOpen,
  MonitorSmartphone,
} from "lucide-react";
import { tools, type Tool } from "./catalogue";
import { inspect } from "./book";
import { Workspace } from "./shell";
import { record } from "./events";
import dynamic from "next/dynamic";
const Reader = dynamic(() => import("./reader/Reader"), {
  ssr: false,
  loading: () => <p role="status">Loading reader…</p>,
});

const Converter = dynamic(() => import("./convert/Converter"), {
  ssr: false,
  loading: () => <p role="status">Opening converter…</p>,
});
const Editor = dynamic(() => import("./editor/Editor"), {
  ssr: false,
  loading: () => <p role="status">Opening editor…</p>,
});
function Catalogue({ all = false }: { all?: boolean }) {
  return (
    <section className="catalogue">
      {!all && (
        <div className="sectionhead">
          <h2>Explore tools</h2>
          <Link prefetch={false} href="/tools">
            View all tools <ArrowRight />
          </Link>
        </div>
      )}
      {(all
        ? tools
        : tools.filter((t) =>
            [
              "epub-reader",
              "ebook-preview",
              "edit-epub-metadata",
              "epub-to-kepub",
            ].includes(t.id),
          )
      ).map(({ title, Icon, detail, id }, i) => (
        <Link prefetch={false} className="row" key={id} href={"/" + id}>
          <span className="number">0{i + 1}</span>
          <Icon />
          <strong>{title}</strong>
          <span className="detail">{detail}</span>
          <ArrowUpRight />
        </Link>
      ))}
    </section>
  );
}
function Selected() {
  const { book, setBook, edit } = useContext(Workspace);
  if (!book) return null;
  return (
    <section className="selected">
      <div className="flex items-center gap-3">
        <BookCheck />
        <strong className="min-w-0 flex-1">
          {edit?.current.title || book.file.name}
          {edit && edit.saved !== edit.current ? " · Unsaved edits" : ""}
        </strong>
        <button
          aria-label="Clear selection"
          onClick={() => {
            if (
              edit?.current !== edit?.saved ||
              confirm(
                "Clear this selection? The original file will stay on your device.",
              )
            )
              setBook(null);
          }}
        >
          <X />
        </button>
      </div>
      <p>
        {book.format} selected · Preliminary checks only. Reloading clears this
        selection.
      </p>
      <Link
        prefetch={false}
        href={book.format === "KEPUB" ? "/kepub-reader" : "/epub-reader"}
      >
        Read now <BookOpen />
      </Link>
      <Link prefetch={false} href="/ebook-preview/">
        Device preview <MonitorSmartphone />
      </Link>
      <p>Book tools</p>
      <div className="flex flex-wrap gap-2">
        {tools
          .filter(
            (t) =>
              t.group !== "Create" &&
              t.id !== "ebook-preview" &&
              !t.id.endsWith("-reader") &&
              !(book.format === "KEPUB" && t.id === "epub-to-kepub"),
          )
          .map((t) => (
            <Link prefetch={false} key={t.id} href={"/" + t.id}>
              {t.title}
            </Link>
          ))}
      </div>
    </section>
  );
}

function Entry({
  converting = false,
  editing = false,
  reading = false,
  preview = false,
}: {
  converting?: boolean;
  editing?: boolean;
  reading?: boolean;
  preview?: boolean;
}) {
  const { book, setBook, edit } = useContext(Workspace);
  const [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [drag, hover] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [ready, setReady] = useState(false);
  const pending = useRef(false);
  useEffect(() => {
    setReady(true);
    function block(e: DragEvent) {
      e.preventDefault();
    }
    window.addEventListener("dragover", block);
    window.addEventListener("drop", block);
    return () => {
      window.removeEventListener("dragover", block);
      window.removeEventListener("drop", block);
    };
  }, []);
  async function choose(files?: FileList) {
    if (pending.current) return;
    if (files && files.length !== 1) {
      fail("Choose one book at a time.");
      return;
    }
    pending.current = true;
    fail("");
    wait(true);
    record("local_selection_started");
    try {
      let file = files?.[0];
      if (!file) {
        const response = await fetch("/the-quiet-peak.epub");
        if (!response.ok)
          throw new Error("The sample is unavailable. Try again.");
        file = new File([await response.blob()], "The Quiet Peak.epub", {
          type: "application/epub+zip",
        });
      }
      const next = await inspect(file);
      if (
        book &&
        edit?.current === edit?.saved &&
        !confirm(
          "Replace your current selection? Your original file will stay on this device.",
        )
      )
        return;
      setBook(next);
      record(files ? "local_selection_succeeded" : "sample_selected");
    } catch (e) {
      record("local_selection_failed");
      fail(
        e instanceof Error &&
          !(e instanceof DOMException) &&
          !(e instanceof TypeError)
          ? e.message
          : "Could not open the book. Try again.",
      );
    } finally {
      pending.current = false;
      wait(false);
    }
  }
  return (
    <>
      <div role="status">
        {busy ? (
          "Checking book…"
        ) : book ? (
          <span className="sr-only">Book selected</span>
        ) : null}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <Selected />
      <div className="desk">
        <div>
          <section
            className={"drop" + (drag ? " dragging" : "")}
            onDragOver={(e) => {
              e.preventDefault();
              hover(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node))
                hover(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              hover(false);
              void choose(e.dataTransfer.files);
            }}
          >
            <div className="drawing" aria-hidden="true" />
            <h2>
              {drag
                ? "Drop to select"
                : book
                  ? "Choose another book"
                  : "Drop your book here"}
            </h2>
            <p>DRM-free EPUB or KEPUB · Up to 32 MiB</p>
            <input
              hidden
              aria-label="Book file"
              type="file"
              ref={input}
              accept=".epub,.kepub,application/epub+zip"
              onChange={(e) => {
                if (e.target.files?.length) void choose(e.target.files);
                e.target.value = "";
              }}
            />
            <button
              className="primary"
              disabled={!ready || busy}
              onClick={() => input.current?.click()}
            >
              <FolderOpen />
              Choose file
            </button>
            <small>
              <LockKeyhole />
              Your book stays on this device
            </small>
          </section>
          {!reading && (
            <div className="create">
              {tools
                .filter((t) => t.group === "Create")
                .map(({ Icon, id, title }) => (
                  <Link prefetch={false} href={"/" + id} key={id}>
                    <Icon />
                    <span>{title}</span>
                    <ArrowUpRight />
                  </Link>
                ))}
            </div>
          )}
        </div>
        <section className="sample">
          <div className="eyebrow">
            <span />
            Sample book
            <span />
          </div>
          <div className="cover" aria-hidden="true">
            The Quiet
            <br />
            Peak
          </div>
          <h3>The Quiet Peak</h3>
          <p>Fuzzy Yeti · Short story</p>
          <button
            className="secondary"
            disabled={!ready || busy}
            onClick={() => void choose()}
          >
            <BookOpen />
            {converting
              ? "Convert sample"
              : editing
                ? "Edit sample"
                : preview
                  ? "Preview sample"
                  : reading
                    ? "Read sample"
                    : "Select sample"}
          </button>
        </section>
      </div>
    </>
  );
}
function ToolPage({ tool }: { tool: Tool }) {
  useEffect(() => {
    record("tool_entry");
  }, [tool.id]);
  return (
    <>
      <Link prefetch={false} className="back" href="/tools">
        ← All tools
      </Link>
      <h1>{tool.title}</h1>
      <p className="intro">{tool.detail}</p>
      <section className="notice">
        <h2>Coming later</h2>
        <p>
          {tool.group === "Create"
            ? "Creation is still in development. No text or URLs are collected here."
            : "You can select a book now. This tool is still in development."}
        </p>
        <Link prefetch={false} className="primary" href="/">
          {tool.group === "Create" ? "Back to workshop" : "Choose a book"}
          <ArrowRight />
        </Link>
      </section>
      <Selected />
    </>
  );
}
export function Workshop({ slug }: { slug: string }) {
  const { book, setBook } = useContext(Workspace);
  const tool = tools.find((t) => t.id === slug);
  const preview = slug === "ebook-preview";
  if (tool?.group === "Convert")
    return book ? (
      <Converter selection={book} />
    ) : (
      <>
        <h1>{tool.title}</h1>
        <p className="intro">
          Prepare a copy for Kobo. Conversion runs in this browser and your
          original stays on this device.
        </p>
        <Entry reading converting />
      </>
    );
  if (tool?.group === "Edit")
    return book ? (
      <Editor slug={slug} selection={book} />
    ) : (
      <>
        <h1>{tool.title}</h1>
        <p className="intro">
          {tool.detail} Edit a local copy. Your original stays unchanged.
        </p>
        <Entry reading editing />
      </>
    );
  if (tool && (preview || tool.id.endsWith("-reader")))
    return book ? (
      <Reader
        key={slug}
        preview={preview}
        file={book.file}
        clear={() => setBook(null)}
      />
    ) : (
      <>
        <h1>{tool.title}</h1>
        <p className="intro">
          {preview
            ? "Compare approximate device layouts and covers locally. Actual device rendering may vary."
            : "Read DRM-free, reflowable EPUB and KEPUB books locally. Up to 32 MiB per file."}
        </p>
        <Entry reading preview={preview} />
      </>
    );
  if (tool) return <ToolPage tool={tool} />;
  if (slug === "tools")
    return (
      <>
        <h1>All tools</h1>
        <p className="intro">
          Read, edit, preview and convert books locally. Creation is in
          development.
        </p>
        <Selected />
        <Catalogue all />
      </>
    );
  return (
    <>
      <header>
        <h1>
          Reading <em>workshop</em>
        </h1>
        <p className="intro">
          Read EPUB and KEPUB books privately on this device.
        </p>
      </header>
      <Entry />
      <Catalogue />
    </>
  );
}
