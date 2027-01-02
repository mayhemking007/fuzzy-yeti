"use client";
import { YetiMascot } from "./brand";
import { useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { workspaceUrl } from "./workflowNavigation";
import { useRouter } from "next/navigation";
import {
  FileUp,
  FolderOpen,
  LockKeyhole,
  BookOpen,
  RefreshCw,
  X,
} from "lucide-react";
import { CoverPreview } from "./CoverPreview";
import { Catalogue } from "./cards";
import { ask } from "./dialog";
import { size, useUrl, summary } from "./summary";
import { tools, type Tool } from "./catalogue";
import { inspect } from "./book";
import { Workspace, ReadingLink } from "./shell";
import { record } from "./events";
import dynamic from "next/dynamic";
const Reader = dynamic(() => import("./reader/Reader"), {
  ssr: false,
  loading: () => <p role="status">Loading reader…</p>,
});

const Creator = dynamic(() => import("./create/Creator"), {
  ssr: false,
  loading: () => (
    <p className="creator-loading" role="status">
      Opening writing desk…
    </p>
  ),
});
const Converter = dynamic(() => import("./convert/Converter"), {
  ssr: false,
  loading: () => <p role="status">Opening converter…</p>,
});
const Editor = dynamic(() => import("./editor/Editor"), {
  ssr: false,
  loading: () => <p role="status">Opening editor…</p>,
});

function Selected({
  replace,
  busy = false,
}: {
  replace?: () => void;
  busy?: boolean;
}) {
  const { book, edit, setBook, creation } = useContext(Workspace);
  const d = edit?.current ?? (book?.creator ? creation?.draft : undefined);
  const cover =
    d?.cover === undefined ? book?.summary?.cover : (d.cover ?? undefined);
  const art = useUrl(cover);
  if (!book) return null;
  const dirty = book.creator
    ? creation?.draft !== creation?.saved
    : edit?.current !== edit?.saved;
  return (
    <section className="selected" aria-label="Selected book">
      {art && cover ? (
        <CoverPreview
          className="jacket"
          src={art}
          type={cover.type}
          alt="Book cover"
          replace={book.creator ? "/" + book.creator : "/change-epub-cover"}
        />
      ) : (
        <div className="jacket">
          <BookOpen />
        </div>
      )}
      <div className="min-w-0">
        <div className="eyebrow">
          {book.format} {book.creator ? "generated" : "selected"} ·{" "}
          {size(book.file.size)}
          {dirty ? " · Unsaved edits" : ""}
        </div>
        <h2>{(d ? d.title : book.summary?.title) || "Untitled book"}</h2>
        <p>
          {(d ? d.author : book.summary?.author) || "Author unavailable"} ·{" "}
          {book.file.name}
        </p>
      </div>
      <div className="book-options">
        {(["Read", "Edit", "Convert"] as const).map((group) => {
          const Action = group === "Read" ? ReadingLink : Link;
          const actions = tools.filter(
            (t) =>
              t.group === group &&
              t.inputs.some((format) => format === book.format) &&
              !(group === "Convert" && book.summary?.convertible === false) &&
              !(group === "Edit" && book.creator),
          );
          if (!actions.length && !(group === "Edit" && book.creator))
            return null;
          return (
            <div
              key={group}
              role="group"
              aria-label={group}
              className="book-actions"
            >
              <strong>{group}</strong>
              {actions.map((t) => (
                <Action
                  key={t.id}
                  prefetch={false}
                  href={
                    group === "Read"
                      ? t.route
                      : workspaceUrl(t.route, book.source)
                  }
                  className={t.id.endsWith("reader") ? "primary" : ""}
                >
                  <t.Icon />
                  {t.id.endsWith("reader") ? "Read Book" : t.title}
                </Action>
              ))}
              {group === "Edit" && book.creator && (
                <Link href={workspaceUrl(book.creator)}>Continue writing</Link>
              )}
            </div>
          );
        })}
      </div>
      <div className="book-management">
        <div className="book-actions">
          {replace && (
            <button disabled={busy} onClick={replace}>
              <RefreshCw />
              Replace Book
            </button>
          )}
          <button disabled={busy} onClick={() => setBook(null)}>
            <X />
            Remove Book
          </button>
        </div>
        <small>
          <LockKeyhole />
          Processed on this device. Download edits before reloading or closing
          this tab.
        </small>
      </div>
    </section>
  );
}
function Entry({ tool }: { tool?: Tool }) {
  const {
    book,
    setBook,
    edit,
    creation,
    resumeSample,
    sampleDirty,
    discardSample,
  } = useContext(Workspace);
  const [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [drag, hover] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [ready, setReady] = useState(false);
  const pending = useRef(false),
    task = useRef<AbortController | null>(null);
  const router = useRouter();
  async function replace() {
    if (
      (edit?.current !== edit?.saved ||
        (book?.creator && creation?.draft !== creation?.saved)) &&
      !(await ask(
        book?.creator
          ? "Replace this generated book? Your unsaved writing draft will remain in this tab."
          : "Replace this book and discard unsaved edits? Your current book stays open until another file is validated.",
        "Choose replacement",
      ))
    )
      return;
    input.current?.click();
  }
  useEffect(() => {
    setReady(true);
    function block(e: DragEvent) {
      e.preventDefault();
    }
    window.addEventListener("dragover", block);
    window.addEventListener("drop", block);
    return () => {
      task.current?.abort();
      window.removeEventListener("dragover", block);
      window.removeEventListener("drop", block);
    };
  }, []);
  async function choose(files?: FileList) {
    if (pending.current) return;
    if (!files && resumeSample) {
      router.push(
        workspaceUrl(tool?.route ?? "/edit-epub-metadata/", "sample"),
      );
      return;
    }
    if (files && files.length !== 1) {
      fail("Choose one book at a time.");
      return;
    }
    pending.current = true;
    fail("");
    wait(true);
    const controller = new AbortController();
    task.current = controller;
    const timer = setTimeout(() => controller.abort(), 20000);
    record("local_selection_started");
    try {
      let file = files?.[0];
      if (!file) {
        const response = await fetch("/the-quiet-peak.epub", {
          signal: controller.signal,
        });
        if (!response.ok)
          throw new Error("The sample is unavailable. Try again.");
        file = new File([await response.blob()], "The Quiet Peak.epub", {
          type: "application/epub+zip",
        });
      }
      const next = await inspect(file);
      next.summary = await summary(file, controller.signal);
      if (controller.signal.aborted)
        throw Error("Opening took too long. Try a smaller book.");
      setBook({ ...next, source: files ? "upload" : "sample" }, true);
      if (tool || !files)
        router.push(
          workspaceUrl(
            tool?.route ?? "/epub-reader/",
            files ? "upload" : "sample",
          ),
        );
      record(
        files ? "local_selection_succeeded" : "sample_selected",
        next.format,
      );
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
      clearTimeout(timer);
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
          {error}{" "}
          <Link
            href={"/contact/?reason=bug" + (tool ? "&tool=" + tool.id : "")}
          >
            Report a bug
          </Link>
        </p>
      )}
      {ready && (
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
      )}
      {book ? (
        <>
          {tool && !(book.creator && tool.group === "Edit") && (
            <Link
              className="primary"
              href={workspaceUrl(tool.route, book.source)}
            >
              Resume {tool.title}
            </Link>
          )}
          <Selected replace={replace} busy={busy} />
          {!resumeSample && (
            <button disabled={!ready || busy} onClick={() => void choose()}>
              <BookOpen /> Try a sample book
            </button>
          )}
        </>
      ) : (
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
              <FileUp aria-hidden="true" className="upload-icon" />
              <h2>
                {drag
                  ? "Drop to select"
                  : busy
                    ? "Checking book…"
                    : "Drop your book here"}
              </h2>
              <p>
                DRM-free {tool?.group === "Convert" ? "EPUB" : "EPUB or KEPUB"}{" "}
                · Up to 32 MiB
              </p>

              <button
                className="primary"
                disabled={!ready || busy}
                onClick={() => input.current?.click()}
              >
                <FolderOpen />
                Choose File
              </button>
              <small>
                <LockKeyhole />
                Your book stays on this device.
              </small>
              {!tool && <small>No account required.</small>}
            </section>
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
            <p>
              Fuzzy Yeti ·{" "}
              {tool?.id === "kepub-reader" || tool?.group === "Convert"
                ? "EPUB sample"
                : "Short story"}
            </p>
            {!resumeSample && (
              <button
                className="secondary"
                disabled={!ready || busy}
                onClick={() => void choose()}
              >
                <BookOpen />
                {tool?.sampleAction ?? "Try a sample book"}
              </button>
            )}
          </section>
        </div>
      )}
      {resumeSample && (
        <div className="book-actions">
          <span>Sample book{sampleDirty && " · Unsaved edits"}</span>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => void choose()}
          >
            Resume sample
          </button>
          {sampleDirty && (
            <button
              disabled={busy}
              onClick={async () => {
                if (
                  await ask(
                    "Discard unsaved sample edits? Export a copy first to keep them.",
                  )
                )
                  discardSample();
              }}
            >
              Discard sample edits
            </button>
          )}
        </div>
      )}
    </>
  );
}
export function Workshop({ slug }: { slug: string }) {
  const { book, workspace } = useContext(Workspace);
  const tool = tools.find((t) => t.id === slug);
  const preview = slug === "ebook-preview";
  if (tool?.group === "Create") {
    const article = slug === "article-to-epub";
    return (
      <>
        <h1 className="creation-title">
          {
            tools.find(
              (t) => t.id === (article ? "article-to-epub" : "text-to-epub"),
            )?.title
          }
        </h1>
        <p className="intro creation-intro">
          {article
            ? "Import a public page or paste formatted text. Pasted content stays in this tab. Export before refreshing or closing it."
            : "Write chapters, add images and design a cover. Preview your book and export it as EPUB or KEPUB."}
        </p>
        <Creator article={article} writing={!!workspace} />
      </>
    );
  }
  if (tool) {
    if (!workspace || !book)
      return (
        <>
          <h1>{tool.title}</h1>
          <p className="intro">
            {tool.detail}{" "}
            {tool.group === "Edit" &&
              "Export a separate copy and keep your original unchanged."}
          </p>
          <Entry tool={tool} />
        </>
      );
    if (tool.group === "Convert")
      return <Converter key={book.source} selection={book} />;
    if (tool.group === "Edit")
      return <Editor key={book.source} slug={slug} selection={book} />;
    return (
      <Reader
        key={slug + book.source}
        preview={preview}
        file={book.file}
        landing={tool.route + "/"}
      />
    );
  }
  if (slug === "tools")
    return (
      <>
        <h1>All Tools</h1>
        <p className="intro">
          Write, read, edit, preview and convert books in one workspace.
        </p>
        <Selected />
        <Catalogue all />
      </>
    );
  return (
    <>
      <header className="welcome">
        <div>
          <h1>
            Your books, <em>your way.</em>
          </h1>
          <p className="intro">
            Read, edit, create and convert ebooks. All in one place.
          </p>
        </div>
        {!book && <YetiMascot variant="book-lover" size={112} />}
      </header>
      <Entry />
      <Catalogue selected={!!book} />
    </>
  );
}
