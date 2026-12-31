import Link from "next/link";
import { CoverPreview } from "../CoverPreview";
import { useUrl } from "../summary";
import { CoverDesigner } from "./CoverDesigner";
import { ask, Dialog } from "../dialog";
import { useEffect, useRef, useState, useContext } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  PanelLeft,
  PanelRight,
  X,
  PenLine,
  Download,
  Undo2,
  Redo2,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  MonitorSmartphone,
} from "lucide-react";
import { BookError } from "@fuzzy-yeti/epub-core";
import { generate, type Manuscript } from "@fuzzy-yeti/epub-core/create";
import { Workspace } from "../shell";
import { durationSince, record } from "../events";
import { blank, chapter, history, withinLimits, type Creation } from "./draft";
import { createDocument, type Editor } from "@tiptap/core";
import { articleData, retrieveImage } from "./article";
import { cleanHTML } from "./content";
import { prepareCover } from "../editor/cover";
import { Writing } from "./Writing";
import { workspaceUrl } from "../workflowNavigation";
import "./creator.css";

export default function Creator({
  article,
  writing,
}: {
  article: boolean;
  writing: boolean;
}) {
  const { creation, setCreation, book, setBook } = useContext(Workspace);
  const editor = useRef<Editor | null>(null);
  const [initial] = useState(blank);
  const [returning, setReturning] = useState(!!creation);
  const state = creation ?? initial;
  const { draft: d, active, past, future } = state,
    c = d.chapters[active];
  const route = article ? "article-to-epub" : "text-to-epub";
  const router = useRouter();
  const [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [notice, tell] = useState("");
  const cover = useUrl(d.cover);
  const landing = "/" + route + "/";
  const [left, setLeft] = useState(true),
    [right, setRight] = useState(true);
  const [compact, setCompact] = useState(false);
  const [panel, setPanel] = useState<"Chapters" | "Book details">("Chapters");
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const mq = matchMedia("(max-width: 960px)");
    function resize() {
      drawer.current?.close();
      setCompact(mq.matches);
    }
    resize();
    mq.addEventListener("change", resize);
    return () => mq.removeEventListener("change", resize);
  }, []);
  function toggle(which: typeof panel) {
    if (compact) {
      setPanel(which);
      drawer.current?.showModal();
    } else if (which === "Chapters") setLeft(!left);
    else setRight(!right);
  }
  function enter() {
    setCreation(state);
    setReturning(true);
    router.push(workspaceUrl(route));
  }
  function resetDraft() {
    setCreation(blank());
    if (!writing) router.push(workspaceUrl(route));
    last.current.key = "";
    fail("");
    tell("");
  }

  const task = useRef<AbortController | null>(null),
    last = useRef({ key: "", time: 0 }),
    coverFile = useRef<HTMLInputElement>(null);
  useEffect(() => {
    record("creator_opened");
    return () => task.current?.abort();
  }, []);
  function change(
    patch: Partial<Manuscript>,
    key = "",
    index = active,
    extra: Partial<Creation> = {},
  ) {
    if ((patch.chapters || patch.cover) && !withinLimits({ ...d, ...patch })) {
      fail(
        "Draft limit reached. Use up to 30 images and 20 MiB including the cover, or simplify long or deeply nested text.",
      );
      return false;
    }
    const now = Date.now(),
      merge = key && key === last.current.key && now - last.current.time < 900;
    last.current = { key, time: now };
    fail("");
    tell("");
    setCreation({
      ...state,
      draft: { ...d, ...patch },
      active: index,
      past: merge ? past : history(past, d),
      future: [],
      ...extra,
    });
    return true;
  }
  function undo(redo = false) {
    const list = redo ? future : past,
      prior = list.at(-1);
    if (!prior) return;
    last.current.key = "";
    fail("");
    tell("");
    setCreation({
      ...state,
      draft: prior,
      active: Math.max(
        0,
        prior.chapters.findIndex((ch) => ch.id === c.id),
      ),
      past: redo ? history(past, d) : past.slice(0, -1),
      future: redo ? future.slice(0, -1) : history(future, d),
    });
  }
  function move(to: number) {
    const next = d.chapters.slice();
    next.splice(active, 1);
    next.splice(to, 0, c);
    change({ chapters: next }, "", to);
  }
  function revise(patch: Partial<typeof c>, key: string) {
    return change(
      {
        chapters: d.chapters.map((ch) => (ch === c ? { ...c, ...patch } : ch)),
      },
      c.id + key,
    );
  }
  async function run(fn: (signal: AbortSignal) => Promise<void>) {
    if (task.current) return;
    const controller = new AbortController();
    task.current = controller;
    wait(true);
    fail("");
    tell("");
    try {
      await fn(controller.signal);
    } catch (e) {
      if (!controller.signal.aborted)
        fail(
          e instanceof BookError
            ? e.message
            : "Could not complete this step. Check the content and try again.",
        );
    } finally {
      task.current = null;
      wait(false);
    }
  }
  function importArticle() {
    const instance = editor.current;
    if (!instance || instance.isDestroyed) return;
    void run(async (signal) => {
      record("article_started");
      try {
        const result = await articleData(d.source, signal);
        if (signal.aborted || instance.isDestroyed) return;
        const body = createDocument(
          cleanHTML(result.content, result.source),
          instance.schema,
        );
        if (!body.textContent.trim())
          throw new BookError("No readable text was found.");
        if (
          (!instance.isEmpty ||
            d.title ||
            d.author ||
            c.title !== "Chapter " + (active + 1)) &&
          !(await ask(
            "Replace the current chapter, its title, book title and author with this article?",
          ))
        )
          return;
        if (signal.aborted || instance.isDestroyed) return;
        if (
          !change(
            {
              title: result.title,
              author: result.author || d.author,
              chapters: d.chapters.map((ch) =>
                ch === c
                  ? { ...c, title: result.title, body: body.toJSON() }
                  : ch,
              ),
            },
            "",
            active,
            { failed: false },
          )
        )
          return;
        setReturning(true);
        router.push(workspaceUrl(route));
        record("article_succeeded");
        tell("Article imported. Review the text and any pending images.");
      } catch (e) {
        if (signal.aborted) return;
        record("article_failed");
        setCreation({ ...state, failed: true });
        throw new BookError(
          (e instanceof BookError ? e.message : "Could not import this page.") +
            " Your draft is unchanged. Paste the article into the editor instead.",
        );
      }
    });
  }
  function make(destination: string) {
    void run(async (signal) => {
      let file = book?.creator ? book.file : undefined;
      if (!file) {
        const start = performance.now();
        record("generation_started");
        record("local_generation");
        try {
          file = await generate(d, signal);
          if (signal.aborted) return;
          record("generation_completed", "EPUB");
        } catch (e) {
          if (!signal.aborted) record("generation_failed");
          throw e;
        } finally {
          durationSince(start);
        }
      }
      if (destination === "download") {
        const a = document.createElement("a"),
          href = URL.createObjectURL(file);
        a.href = href;
        a.download = file.name;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(href), 30000);
        record("epub_download", "EPUB");
        tell("EPUB prepared. Check your downloads.");
        last.current.key = "";
        setCreation({ ...state, saved: d });
        if (!book)
          setBook({
            source: "generated",
            file,
            format: "EPUB",
            creator: route,
          });
      } else {
        setBook({ source: "generated", file, format: "EPUB", creator: route });
        router.push(workspaceUrl(destination, "generated"));
      }
    });
  }

  function setCover(file: File) {
    void run(async (signal) => {
      const blob = await prepareCover(file);
      if (!signal.aborted) change({ cover: blob });
    });
  }
  const source = (
    <section className="article-import">
      <h2>{!writing ? "Import from URL" : "Attribution"}</h2>
      <label>
        Source URL
        <input
          type="url"
          maxLength={4096}
          placeholder="https://…"
          value={d.source}
          onChange={(e) =>
            change({ source: e.target.value }, "source", active, {
              failed: false,
            })
          }
        />
      </label>
      <p>The source link is included in the book.</p>
      {!writing && (
        <>
          <p>
            Our server retrieves the public page when you import. Editing and
            book creation stay on your device.
          </p>
          <button
            className="primary"
            disabled={!d.source.trim()}
            onClick={importArticle}
          >
            Import article
          </button>
          <p>
            Or{" "}
            <button
              className="focus-writing"
              onClick={() => editor.current?.commands.focus()}
            >
              paste directly in the editor
            </button>
            . Only import material you have the right to use.
          </p>
        </>
      )}
    </section>
  );
  const chapters = (
    <section className="chapter-panel">
      <h2>Chapters</h2>
      {d.chapters.map((ch, i) => (
        <button
          className="chapter-choice"
          key={ch.id}
          aria-current={i === active ? "true" : undefined}
          onClick={() => {
            setCreation({ ...state, active: i });
            drawer.current?.close();
          }}
        >
          {i + 1}. {ch.title || "Untitled"}
        </button>
      ))}
      <div className="moves">
        <button
          aria-label="Move chapter up"
          disabled={!active}
          onClick={() => move(active - 1)}
        >
          <ArrowUp />
        </button>
        <button
          aria-label="Move chapter down"
          disabled={active === d.chapters.length - 1}
          onClick={() => move(active + 1)}
        >
          <ArrowDown />
        </button>
        <button
          aria-label="Remove chapter"
          disabled={d.chapters.length === 1}
          onClick={async () => {
            if (await ask("Remove this chapter?"))
              change(
                { chapters: d.chapters.filter((ch) => ch !== c) },
                "",
                Math.max(0, active - 1),
              );
          }}
        >
          <Trash2 />
        </button>
      </div>
      <button
        disabled={d.chapters.length >= 500}
        onClick={() => {
          drawer.current?.close();
          change(
            {
              chapters: [...d.chapters, chapter(d.chapters.length + 1)],
            },
            "",
            d.chapters.length,
          );
        }}
      >
        <Plus />
        Add chapter
      </button>
    </section>
  );
  const details = (
    <section className="details-panel">
      <h2>Book details</h2>
      {(article || d.source) && source}
      {(["title", "author", "language", "description"] as const).map((name) => (
        <label key={name}>
          {name[0].toUpperCase() + name.slice(1)}
          {name === "description" ? (
            <textarea
              value={d[name]}
              rows={3}
              maxLength={5000}
              onChange={(e) => change({ [name]: e.target.value }, name)}
            />
          ) : (
            <input
              maxLength={200}
              value={d[name]}
              onChange={(e) => change({ [name]: e.target.value }, name)}
            />
          )}
        </label>
      ))}
      <h2>Cover</h2>
      {cover && d.cover && (
        <CoverPreview
          src={cover}
          type={d.cover.type}
          alt="Draft cover"
          replace={() => coverFile.current?.click()}
        />
      )}
      <input
        hidden
        ref={coverFile}
        type="file"
        accept="image/jpeg,image/png"
        aria-label="Custom cover"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setCover(f);
          e.target.value = "";
        }}
      />
      <CoverDesigner
        title={d.title}
        author={d.author}
        apply={(blob) => change({ cover: blob })}
      />
      <button onClick={() => coverFile.current?.click()}>Upload cover</button>
      {cover && (
        <button onClick={() => change({ cover: undefined })}>
          Remove cover
        </button>
      )}
    </section>
  );
  const page = (
    <section className="page-editor">
      {!writing && <h2>Paste article</h2>}
      <input
        hidden={!writing}
        aria-label="Chapter title"
        className="chapter-name"
        value={c.title}
        maxLength={200}
        onChange={(e) => revise({ title: e.target.value }, "title")}
      />
      <Writing
        key={c.id}
        chapter={active + 1}
        body={c.body}
        base={d.source}
        fallback={state.failed}
        onChange={(body, key) => revise({ body }, key)}
        onReady={(instance) => {
          editor.current = instance;
        }}
        retrieve={retrieveImage}
        onError={fail}
        undo={undo}
      />
      {!writing && !(creation && returning) && (
        <button className="primary continue" onClick={enter}>
          Continue to editor
        </button>
      )}
    </section>
  );
  const status = (
    <>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {(busy || notice) && (
        <div role="status" className="desk-message">
          {busy ? (
            <>
              Preparing…{" "}
              <button onClick={() => task.current?.abort()}>Cancel</button>
            </>
          ) : (
            notice
          )}
        </div>
      )}
    </>
  );
  if (!writing && !article)
    return (
      <section className="creator writing-start">
        <div className="start-card">
          <div>
            <PenLine />
            <h2>
              {creation
                ? d.title || "Untitled draft"
                : "Start with a blank chapter"}
            </h2>
            <p>
              Your draft is kept in this tab. Export your book before refreshing
              or closing it.
            </p>
            <button className="primary" onClick={enter}>
              {creation ? "Resume draft" : "Start writing"}
            </button>
            {creation && (
              <button
                onClick={async () => {
                  if (
                    d === state.saved ||
                    (await ask(
                      "Discard the current draft and start a new book?",
                    ))
                  )
                    resetDraft();
                }}
              >
                Start new book
              </button>
            )}
          </div>
          <div className="desk-sketch" aria-hidden="true">
            <div>
              <strong>Chapters</strong>
              <span>01　The village</span>
              <span>02　The ascent</span>
              <span>03　First light</span>
            </div>
            <div>
              <strong>The village</strong>Every morning the mountain sent a
              shadow down to the village. It crossed the lake first, then the
              school.
            </div>
            <div>
              The Quiet Peak<small>Fuzzy Yeti</small>
            </div>
          </div>
        </div>
      </section>
    );
  if (!writing)
    return (
      <section className="creator article-start">
        {creation && returning && (
          <section className="book-actions" aria-label="Existing draft">
            <strong>Existing draft</strong>
            <button className="primary" disabled={busy} onClick={enter}>
              Continue editing
            </button>
            <button
              disabled={busy}
              onClick={async () => {
                if (
                  d !== state.saved &&
                  !(await ask(
                    "Discard unsaved changes and start a new article?",
                    "Discard and start new",
                  ))
                )
                  return;
                last.current.key = "";
                setReturning(false);
                setCreation(undefined);
                fail("");
                tell("");
              }}
            >
              Start new article
            </button>
          </section>
        )}
        {(d.title || d.chapters.length > 1) && (
          <p>
            Editing chapter {active + 1} of your current draft. Importing will
            ask before replacing your work.
          </p>
        )}
        {status}
        <fieldset disabled={busy} inert={busy} className="article-entry">
          {source}
          {page}
        </fieldset>
      </section>
    );
  return (
    <section className="creator writing-desk" aria-label="Writing workspace">
      <div className="desk-head">
        <Link
          prefetch={false}
          href={landing}
          aria-label={
            article ? "Back to Article to EPUB" : "Back to Create New EPUB"
          }
        >
          <ArrowLeft />
          <span>{article ? "Article to EPUB" : "Create New EPUB"}</span>
        </Link>
        <div className="draft-identity">
          <h1 title={d.title}>{d.title.trim() || "Untitled book"}</h1>
          <span>
            {state.saved === d ? "Draft in this tab" : "Unsaved changes"}
          </span>
        </div>
        <fieldset className="createbar" disabled={busy}>
          <button
            aria-label="Undo"
            title="Undo"
            disabled={!past.length}
            onClick={() => undo()}
          >
            <Undo2 />
          </button>
          <button
            aria-label="Redo"
            title="Redo"
            disabled={!future.length}
            onClick={() => undo(true)}
          >
            <Redo2 />
          </button>
          <button
            onClick={async () => {
              if (await ask("Discard this draft and start again?")) {
                resetDraft();
              }
            }}
          >
            Reset
          </button>

          <button onClick={() => make("ebook-preview")}>
            <MonitorSmartphone />
            Preview
          </button>
          <button
            aria-label="Convert to KEPUB"
            onClick={() => make("epub-to-kepub")}
          >
            <span>Convert to</span> KEPUB
          </button>
          <button className="primary" onClick={() => make("download")}>
            <Download />
            Export EPUB
          </button>
        </fieldset>
      </div>
      {status}
      <div className="desk-tools">
        <button
          aria-expanded={compact ? undefined : left}
          onClick={() => toggle("Chapters")}
        >
          <PanelLeft />
          Chapters
        </button>
        {article && (
          <button
            disabled={busy}
            onClick={() => {
              router.push(landing);
              tell("");
              fail("");
            }}
          >
            Import or paste
          </button>
        )}
        <button
          aria-expanded={compact ? undefined : right}
          onClick={() => toggle("Book details")}
        >
          Book details
          <PanelRight />
        </button>
      </div>
      <div inert={busy} className="writinggrid">
        {!compact && left && chapters}
        {page}
        {!compact && right && details}
      </div>
      <Dialog ref={drawer} className="modal writing-drawer" aria-label={panel}>
        <button
          className="drawer-close"
          aria-label="Close panel"
          onClick={() => drawer.current?.close()}
        >
          <X />
        </button>
        {compact && (
          <div inert={busy}>{panel === "Chapters" ? chapters : details}</div>
        )}
        {compact && status}
      </Dialog>
      <div className="desk-foot">
        Draft in this tab. Export before refreshing or closing.
      </div>
    </section>
  );
}
