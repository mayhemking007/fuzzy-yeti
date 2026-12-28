import { ask } from "../dialog";
import { useEffect, useRef, useState, useContext } from "react";
import { useRouter } from "next/navigation";
import {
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
import { drawCover, cleanHTML } from "./content";
import { prepareCover } from "../editor/cover";
import { Writing } from "./Writing";
import "./creator.css";

export default function Creator({ article }: { article: boolean }) {
  const { creation, setCreation, book, setBook, edit } = useContext(Workspace);
  const editor = useRef<Editor | null>(null);
  const [initial] = useState(blank);
  const state = creation ?? initial;
  const { draft: d, active, past, future } = state,
    c = d.chapters[active];
  const route = article ? "article-to-epub" : "text-to-epub";
  const router = useRouter();
  const [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [notice, tell] = useState(""),
    [cover, show] = useState("");
  const task = useRef<AbortController | null>(null),
    last = useRef({ key: "", time: 0 }),
    coverFile = useRef<HTMLInputElement>(null);
  useEffect(() => {
    record("creator_opened");
    return () => task.current?.abort();
  }, []);
  useEffect(() => {
    if (!d.cover) {
      show("");
      return;
    }
    const url = URL.createObjectURL(d.cover);
    show(url);
    return () => URL.revokeObjectURL(url);
  }, [d.cover]);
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
        if (!book) setBook({ file, format: "EPUB", creator: route });
      } else {
        if (!book?.creator && book && edit?.current !== edit?.saved)
          throw new BookError(
            "Export or reset unsaved edits to the selected book before switching books.",
          );
        if (
          book &&
          !book.creator &&
          !(await ask(
            "Switch the active book to this draft? The original file stays on your device.",
          ))
        )
          return;
        if (!book?.creator) setBook({ file, format: "EPUB", creator: route });
        router.push("/" + destination + "/");
      }
    });
  }
  function setCover(file?: File) {
    void run(async (signal) => {
      if (!file && !d.title.trim())
        throw new BookError("Enter a book title first.");
      const blob = file
        ? await prepareCover(file)
        : await drawCover(d.title, d.author);
      if (!signal.aborted) change({ cover: blob });
    });
  }
  return (
    <section className="creator">
      <div className="eyebrow">Writing desk</div>

      <p className="intro">
        Writing and pasted text stay on this device. Drafts last until you
        reload or clear this tab.
      </p>
      <fieldset disabled={busy} inert={busy}>
        <div className="createbar">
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
                setCreation(blank());
                last.current.key = "";
                fail("");
                tell("");
              }
            }}
          >
            Reset
          </button>
          <span>{state.saved === d ? "" : "Unsaved changes"}</span>
          <button onClick={() => make("ebook-preview")}>
            <MonitorSmartphone />
            Preview
          </button>
          <button onClick={() => make("epub-to-kepub")}>
            Convert to KEPUB
          </button>
          <button className="primary" onClick={() => make("download")}>
            <Download />
            Export EPUB
          </button>
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <p role="status">{busy ? "Preparing…" : notice}</p>
        <div className={article ? "writinggrid article-grid" : "writinggrid"}>
          <div className="bookpanels">
            {(article || d.source) && (
              <section className="article-import">
                <h2>{article ? "Import article" : "Attribution"}</h2>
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
                {article && (
                  <>
                    <p>
                      Our server retrieves the public page when you import.
                      Editing and book creation stay on your device.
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
            )}
            <details className="chapter-panel" open>
              <summary>Chapters</summary>
              {d.chapters.map((ch, i) => (
                <button
                  className="chapter-choice"
                  key={ch.id}
                  aria-current={i === active ? "true" : undefined}
                  onClick={() => setCreation({ ...state, active: i })}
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
                onClick={() =>
                  change(
                    {
                      chapters: [...d.chapters, chapter(d.chapters.length + 1)],
                    },
                    "",
                    d.chapters.length,
                  )
                }
              >
                <Plus />
                Add chapter
              </button>
            </details>
          </div>
          <section className="page-editor">
            {article && <h2>Write or paste article</h2>}
            <input
              aria-label="Chapter title"
              className="chapter-name"
              value={c.title}
              maxLength={200}
              onChange={(e) => revise({ title: e.target.value }, "title")}
            />
            <Writing
              key={c.id}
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
          </section>
          <details className="details-panel" open>
            <summary>Book details</summary>
            {(["title", "author", "language", "description"] as const).map(
              (name) => (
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
              ),
            )}
            <h2>Cover</h2>
            {cover && <img src={cover} alt="Draft cover" />}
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
            <button onClick={() => setCover()}>Generate cover</button>
            <button onClick={() => coverFile.current?.click()}>
              Upload cover
            </button>
            {cover && (
              <button onClick={() => change({ cover: undefined })}>
                Remove cover
              </button>
            )}
          </details>
        </div>
      </fieldset>
      {busy && <button onClick={() => task.current?.abort()}>Cancel</button>}
    </section>
  );
}
