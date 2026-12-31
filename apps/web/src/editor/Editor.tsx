import { CoverPreview } from "../CoverPreview";
import { CoverDesigner } from "../create/CoverDesigner";
import { useUrl, coverArt } from "../summary";
import { ask } from "../dialog";
import { useState, useMemo, useEffect, useContext, useRef } from "react";
import Link from "next/link";
import { workspaceUrl } from "../workflowNavigation";
import {
  ArrowUp,
  ArrowDown,
  Trash2,
  Undo2,
  Download,
  GripVertical,
  BookOpen,
  MonitorSmartphone,
  ImagePlus,
} from "lucide-react";
import { openBook, BookError } from "@fuzzy-yeti/epub-core";
import {
  startEditing,
  editedFile,
  problem,
  type Draft,
} from "@fuzzy-yeti/epub-core/edit";
import { Workspace, ReadingLink } from "../shell";
import { inspect, type Selection } from "../book";
import { record } from "../events";
import { tools } from "../catalogue";
import { change, undo, type Session } from "./session";
import { prepareCover } from "./cover";
import "./editor.css";

function explain(error: unknown) {
  return error instanceof BookError
    ? error.message
    : "Could not process this edition safely. Check the file or try another copy.";
}
export default function Editor({
  selection,
  slug,
}: {
  selection: Selection;
  slug: string;
}) {
  const { edit, setEdit } = useContext(Workspace);
  const [error, fail] = useState("");
  useEffect(() => {
    if (edit) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
      fail("Opening timed out. Try a smaller book.");
    }, 20000);
    openBook(selection.file, controller.signal)
      .then((source) => {
        if (controller.signal.aborted) return;
        const { initial, movable } = startEditing(source);
        setEdit({
          source,
          initial,
          movable,
          current: initial,
          saved: initial,
          history: [],
        });
        record("editor_opened");
      })
      .catch((e) => {
        if (!controller.signal.aborted) fail(explain(e));
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [selection, edit, setEdit]);
  if (!edit)
    return (
      <section className="notice">
        <h2>Book editor</h2>
        <p role={error ? "alert" : "status"}>
          {error || "Checking this edition…"}
        </p>
        <Link className="primary" href={"/" + slug + "/"}>
          {error ? "Choose another book" : "Cancel"}
        </Link>
      </section>
    );
  return <Desk session={edit} selection={selection} slug={slug} />;
}

function Desk({
  session: s,
  selection,
  slug,
}: {
  session: Session;
  selection: Selection;
  slug: string;
}) {
  const { setEdit } = useContext(Workspace);
  const { source, current: d, history } = s;
  const [busy, wait] = useState(""),
    [error, fail] = useState(""),
    [message, tell] = useState("");
  const cover = useMemo(
    () => (d.cover === undefined ? coverArt(source) : (d.cover ?? undefined)),
    [source, d.cover],
  );
  const url = useUrl(cover);
  const [gray, grayscale] = useState(false);
  const coverInput = useRef<HTMLInputElement>(null),
    drag = useRef<number | null>(null),
    typing = useRef("");
  const task = useRef<AbortController | null>(null);
  useEffect(() => () => task.current?.abort(), []);
  const issue = problem(d),
    dirty = d !== s.saved,
    chapters = d.chapters;
  const reset = () => {
    typing.current = "";
    fail("");
    tell("");
  };
  function update(patch: Partial<Draft>, key = "") {
    const merge = !!key && typing.current === key;
    reset();
    typing.current = key;
    setEdit(change(s, patch, merge));
  }
  function move(from: number, to: number) {
    if (!s.movable || from === to || to < 0 || to >= chapters.length) return;
    const next = chapters.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    update({ chapters: next });
    tell("Moved to position " + (to + 1) + ".");
  }
  async function work(file?: File) {
    if (task.current) return;
    const controller = new AbortController();
    task.current = controller;
    reset();
    wait(file ? "Checking image…" : "Checking and packing your book…");
    try {
      if (file) {
        const cover = await prepareCover(file);
        if (!controller.signal.aborted) update({ cover });
      } else {
        record("export_started");
        const { file: output } = await editedFile(
          source,
          d,
          selection.format === "KEPUB",
          controller.signal,
        );
        await inspect(output);
        if (controller.signal.aborted) return;
        const href = URL.createObjectURL(output),
          a = document.createElement("a");
        a.href = href;
        a.download = output.name;
        document.body.appendChild(a);
        record("export_ready", selection.format);
        a.click();
        record("edit_download", selection.format);
        a.remove();
        setTimeout(() => URL.revokeObjectURL(href), 30000);
        setEdit({ ...s, saved: d });

        tell("Copy prepared. Check your browser downloads.");
      }
    } catch (e) {
      if (!controller.signal.aborted) {
        fail(explain(e));
        if (!file) record("export_failed");
      }
    } finally {
      task.current = null;
      wait("");
    }
  }
  const read =
    selection.format === "KEPUB" ? "/kepub-reader/" : "/epub-reader/";
  return (
    <section className="editor">
      <header>
        <div>
          <Link href={"/" + slug + "/"}>
            ← {tools.find((t) => t.id === slug)?.title}
          </Link>
          <span className="eyebrow">
            {selection.source === "sample"
              ? "Sample book editor"
              : "Book editor"}
          </span>
          <h1>{d.title.trim() || "Untitled book"}</h1>
          <p>
            {dirty
              ? "Unsaved changes"
              : d === s.initial
                ? "Original book"
                : "Export prepared"}{" "}
            · This tab only. Download your changes before refreshing or closing
            this tab.
          </p>
        </div>
        <div className="actions">
          <button
            disabled={!!busy || !history.length}
            onClick={() => {
              reset();
              setEdit(undo(s));
            }}
          >
            <Undo2 />
            Undo
          </button>
          <button
            disabled={!!busy || d === s.initial}
            onClick={async () => {
              if (await ask("Reset all edits to the original book?")) {
                reset();
                setEdit({
                  ...s,
                  current: s.initial,
                  saved: s.initial,
                  history: [],
                });
              }
            }}
          >
            Reset
          </button>
          <button
            className="primary"
            disabled={!!busy || !!issue}
            onClick={() => void work()}
          >
            <Download />
            Export copy
          </button>
        </div>
      </header>
      <div role="navigation" className="edittabs" aria-label="Book editing">
        {tools
          .filter((t) => t.group === "Edit")
          .map(({ Icon, id, title }) => (
            <Link
              key={id}
              prefetch={false}
              aria-current={slug === id ? "page" : undefined}
              href={workspaceUrl(id, selection.source)}
            >
              <Icon />
              {title}
            </Link>
          ))}
      </div>
      <div role="status">{busy || message}</div>
      {busy && <button onClick={() => task.current?.abort()}>Cancel</button>}
      {(error || issue) && (
        <p className="error" role="alert">
          {error || issue}
        </p>
      )}
      <div className="editgrid">
        <fieldset disabled={!!busy} onBlur={() => (typing.current = "")}>
          {slug === "edit-epub-metadata" ? (
            <>
              <h2>Book details</h2>
              {(["title", "author", "language", "description"] as const).map(
                (name) => {
                  const props = {
                    value: d[name],
                    onChange: (e: { target: { value: string } }) =>
                      update({ [name]: e.target.value }, name),
                  };
                  return (
                    <label key={name}>
                      {name === "language"
                        ? "Language code"
                        : name[0].toUpperCase() + name.slice(1)}
                      {name === "description" ? (
                        <textarea {...props} rows={6} />
                      ) : (
                        <input
                          {...props}
                          placeholder={
                            name === "language" ? "en, fr-CA, de" : undefined
                          }
                          required={name !== "author"}
                        />
                      )}
                    </label>
                  );
                },
              )}
              <p>
                Edits apply to the first value of each field. Additional authors
                and titles are preserved.
              </p>
            </>
          ) : slug === "change-epub-cover" ? (
            <>
              <h2>Cover image</h2>
              <p>
                JPEG or PNG · up to 10 MiB and 25 megapixels. Larger images are
                scaled to 8 megapixels for reading.
              </p>
              <input
                hidden
                type="file"
                ref={coverInput}
                aria-label="Cover file"
                accept="image/jpeg,image/png"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void work(file);
                }}
              />
              <button
                className="secondary"
                onClick={() => coverInput.current?.click()}
              >
                <ImagePlus />
                Choose cover
              </button>
              <CoverDesigner
                title={d.title}
                author={d.author}
                apply={(cover) => {
                  update({ cover });
                  return true;
                }}
              />
              <button
                disabled={!(d.cover === undefined ? source.cover : d.cover)}
                onClick={async () => {
                  if (await ask("Remove the declared book cover?"))
                    update({ cover: null });
                }}
              >
                <Trash2 />
                Remove cover
              </button>
              {d.cover && !(d.cover instanceof File) && (
                <p>Replacement resized for reading.</p>
              )}
              <p>
                Changes the declared cover. Existing illustrations and separate
                cover pages stay in the book.
              </p>
            </>
          ) : (
            <>
              <h2>Reading order</h2>
              <p>
                Drag chapters or use the arrows. Renaming updates contents and
                matching plain headings.
              </p>
              {!s.movable && (
                <p>
                  Complex navigation or non-linear pages prevent safe reordering
                  and removal. Only unambiguous labels can be renamed.
                </p>
              )}
              <ol>
                {chapters.map((c, i) => (
                  <li
                    key={c.path}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (drag.current !== null) move(drag.current, i);
                      drag.current = null;
                    }}
                  >
                    <span
                      draggable={s.movable}
                      onDragStart={(e) => {
                        drag.current = i;
                        e.dataTransfer.setData("text/plain", String(i));
                      }}
                      onDragEnd={() => (drag.current = null)}
                    >
                      {s.movable && <GripVertical />}
                      {i + 1}
                    </span>
                    <input
                      aria-label={"Chapter " + (i + 1)}
                      value={c.label}
                      disabled={!c.rename}
                      maxLength={300}
                      onChange={(e) =>
                        update(
                          {
                            chapters: chapters.map((x) =>
                              x === c ? { ...c, label: e.target.value } : x,
                            ),
                          },
                          c.path,
                        )
                      }
                    />
                    <div>
                      <button
                        disabled={!s.movable || !i}
                        aria-label={"Move chapter " + (i + 1) + " up"}
                        onClick={() => move(i, i - 1)}
                      >
                        <ArrowUp />
                      </button>
                      <button
                        disabled={!s.movable || i === chapters.length - 1}
                        aria-label={"Move chapter " + (i + 1) + " down"}
                        onClick={() => move(i, i + 1)}
                      >
                        <ArrowDown />
                      </button>
                      <button
                        disabled={!c.remove || chapters.length === 1}
                        aria-label={"Remove chapter " + (i + 1)}
                        onClick={async () => {
                          if (
                            await ask(
                              "Remove this chapter from the edited copy?",
                            )
                          )
                            update({
                              chapters: chapters.filter((x) => x !== c),
                            });
                        }}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}
        </fieldset>
        <section className="editproof" aria-label="Live preview">
          <div className="eyebrow">Live preview</div>
          {url && cover ? (
            <CoverPreview
              src={url}
              type={cover.type}
              gray={gray}
              alt="Current cover"
              replace={
                slug === "change-epub-cover"
                  ? () => coverInput.current?.click()
                  : "/change-epub-cover"
              }
            />
          ) : (
            <div className="blank-art">
              {d.cover === undefined && source.cover
                ? "Cover unavailable"
                : "No cover"}
            </div>
          )}
          {url && (
            <button aria-pressed={gray} onClick={() => grayscale(!gray)}>
              Grayscale {gray ? "on" : "off"}
            </button>
          )}
          <h2>{d.title}</h2>
          <p>{d.author}</p>
          <p>{d.language}</p>
          <p className="summary">{d.description}</p>
          <details open={slug === "manage-epub-chapters"}>
            <summary>Contents · {chapters.length}</summary>
            {chapters.map((c) => (
              <p key={c.path}>{c.label}</p>
            ))}
          </details>
          <ReadingLink className="secondary" href="/ebook-preview/">
            <MonitorSmartphone />
            Device Preview
          </ReadingLink>
          {selection.format === "EPUB" && (
            <Link
              prefetch={false}
              href={workspaceUrl("epub-to-kepub", selection.source)}
            >
              Convert to KEPUB
            </Link>
          )}
          <ReadingLink href={read}>
            <BookOpen />
            Read book
          </ReadingLink>
        </section>
      </div>
    </section>
  );
}
