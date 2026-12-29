import { YetiMascot } from "../brand";
import { ask, linkPrompt } from "../dialog";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { TableKit } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef } from "react";
import {
  Bold,
  Italic,
  Underline,
  Link2,
  List,
  ListOrdered,
  Quote,
  Code2,
  ImagePlus,
  Table2,
} from "lucide-react";
import { type Block, publicLink } from "@fuzzy-yeti/epub-core/create";
import { BookError } from "@fuzzy-yeti/epub-core";
import { cleanHTML, Picture, imageData, notes } from "./content";
import { record } from "../events";

type Props = {
  chapter: number;
  body: Block;
  base: string;
  fallback: boolean;
  onChange: (body: Block, key: string) => boolean;
  onError: (s: string) => void;
  onReady: (editor: Editor) => void;
  undo: (redo: boolean) => void;
  retrieve?: (url: string, signal: AbortSignal) => Promise<File>;
};
export function Writing(props: Props) {
  const current = useRef(props);
  current.current = props;
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const picker = useRef<HTMLInputElement>(null),
    replace = useRef<number | undefined>(undefined);
  const last = useRef(props.body);
  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        undoRedo: false,
        link: { openOnClick: false, autolink: false, linkOnPaste: false },
      }),
      Picture,
      TableKit,
      ...notes,
    ],
    content: props.body,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-label": "Chapter content",
        "aria-multiline": "true",
        spellcheck: "false",
      },
      handleDOMEvents: {
        drop(_v, event) {
          event.preventDefault();
          return true;
        },
        keydown(_v, event) {
          if (
            (event.ctrlKey || event.metaKey) &&
            ["z", "y"].includes(event.key.toLowerCase())
          ) {
            event.preventDefault();
            current.current.undo(
              event.shiftKey || event.key.toLowerCase() === "y",
            );
            return true;
          }
          return false;
        },
        paste(_v, event) {
          event.preventDefault();
          const data = event.clipboardData;
          if (!data || !editor) return true;
          try {
            const html = data.getData("text/html"),
              plain = data.getData("text/plain");
            const file = Array.from(data.files).find((f) =>
              f.type.startsWith("image/"),
            );
            if (file && !plain.trim() && !html.replace(/<[^>]*>/g, "").trim())
              void insert(file);
            else if (html) {
              const clean = cleanHTML(html, current.current.base);
              if (clean.trim()) editor.commands.insertContent(clean);
              else if (plain) pastePlain(editor, plain);
              else
                throw new BookError(
                  "No supported content. Try plain text or upload an image.",
                );
            } else if (plain) pastePlain(editor, plain);
            else
              throw new BookError(
                "This clipboard format is unavailable. Try plain text or upload an image.",
              );
            record("manual_paste");
            if (current.current.fallback) record("fallback_paste");
          } catch (e) {
            error(e);
          }
          return true;
        },
      },
    },
    onUpdate({ editor: instance, transaction }) {
      const body = instance.getJSON();
      if (
        current.current.onChange(body, transaction.getMeta("field") ?? "text")
      )
        last.current = body;
      else instance.commands.setContent(last.current, { emitUpdate: false });
    },
  });
  useEffect(() => {
    if (editor) current.current.onReady(editor);
  }, [editor]);
  useEffect(() => {
    if (editor && last.current !== props.body) {
      last.current = props.body;
      editor.commands.setContent(props.body, { emitUpdate: false });
    }
  }, [editor, props.body]);
  function error(e: unknown) {
    current.current.onError(
      e instanceof BookError
        ? e.message
        : "Could not insert this content. Try a smaller selection.",
    );
  }
  async function insert(file: File | Promise<File>, pos?: number) {
    if (!editor) return;
    const original =
      pos === undefined ? undefined : editor.state.doc.nodeAt(pos);
    try {
      const src = await imageData(await file);
      if (editor.isDestroyed) return;
      if (pos !== undefined && original) {
        if (editor.state.doc.nodeAt(pos) !== original)
          throw new BookError("Image position changed. Try again.");
        editor.view.dispatch(
          editor.state.tr.setNodeMarkup(pos, undefined, {
            ...original.attrs,
            src,
            remote: "",
          }),
        );
      } else if (
        !editor
          .chain()
          .focus()
          .insertContent({ type: "picture", attrs: { src } })
          .run()
      )
        throw new BookError(
          "Move outside the current block to insert this image.",
        );
    } catch (e) {
      if (!editor.isDestroyed) error(e);
    }
  }
  if (!editor) return <p role="status">Preparing the page…</p>;
  const chain = () => editor.chain().focus();
  const tools = [
    ["Bold", "bold", Bold, () => chain().toggleBold().run()],
    ["Italic", "italic", Italic, () => chain().toggleItalic().run()],
    [
      "Underline",
      "underline",
      Underline,
      () => chain().toggleUnderline().run(),
    ],
    [
      "Link",
      "link",
      Link2,
      async () => {
        const input = await linkPrompt(
          "Enter an HTTP or HTTPS link, or leave blank to remove it.",
          editor.getAttributes("link").href ?? "",
        );
        if (input === null) return;
        if (!input.trim())
          return chain().extendMarkRange("link").unsetLink().run();
        const href = publicLink(input);
        if (!href) return props.onError("Enter a full HTTP or HTTPS link.");
        chain().extendMarkRange("link").setLink({ href }).run();
      },
    ],
    ["Bullet list", "bulletList", List, () => chain().toggleBulletList().run()],
    [
      "Numbered list",
      "orderedList",
      ListOrdered,
      () => chain().toggleOrderedList().run(),
    ],
    ["Blockquote", "blockquote", Quote, () => chain().toggleBlockquote().run()],
    ["Code block", "codeBlock", Code2, () => chain().toggleCodeBlock().run()],
    [
      "Insert table",
      "table",
      Table2,
      () =>
        chain().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run(),
    ],
    [
      "Insert image",
      "picture",
      ImagePlus,
      () => {
        replace.current = undefined;
        picker.current?.click();
      },
    ],
  ] as const;
  const pictures: {
    pos: number;
    remote: string;
    caption: string;
    alt: string;
    missing: boolean;
  }[] = [];
  editor.state.doc.descendants((n, pos) => {
    if (n.type.name === "picture")
      pictures.push({
        pos,
        remote: n.attrs.remote,
        caption: n.attrs.caption,
        alt: n.attrs.alt,
        missing: !n.attrs.src,
      });
  });
  function describe(pos: number, key: string, value: string) {
    const node = editor!.state.doc.nodeAt(pos)!;
    editor!.view.dispatch(
      editor!.state.tr
        .setNodeMarkup(pos, undefined, { ...node.attrs, [key]: value })
        .setMeta("field", key + pos),
    );
  }
  const words = editor.getText().trim().split(/\s+/).filter(Boolean).length;
  return (
    <>
      <div
        className="formatbar"
        role="group"
        aria-label="Text formatting"
        onMouseDown={(e) => {
          if ((e.target as Element).closest("button")) e.preventDefault();
        }}
      >
        <select
          aria-label="Paragraph style"
          value={
            editor.isActive("heading")
              ? editor.getAttributes("heading").level
              : 0
          }
          onChange={(e) => {
            const n = Number(e.target.value);
            if (n)
              chain()
                .setHeading({ level: n as 1 | 2 | 3 })
                .run();
            else chain().setParagraph().run();
          }}
        >
          <option value={0}>Paragraph</option>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>
              Heading {n}
            </option>
          ))}
        </select>
        {tools.map(([label, name, Icon, run]) => (
          <button
            key={name}
            title={label}
            aria-label={label}
            aria-pressed={editor.isActive(name)}
            onClick={run}
          >
            <Icon />
          </button>
        ))}
        {editor.isActive("table") && (
          <>
            <button onClick={() => chain().addRowAfter().run()}>Add row</button>
            <button onClick={() => chain().addColumnAfter().run()}>
              Add column
            </button>
            <button onClick={() => chain().deleteTable().run()}>
              Delete table
            </button>
          </>
        )}
      </div>
      <input
        hidden
        type="file"
        aria-label="Chapter image"
        accept="image/jpeg,image/png"
        ref={picker}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void insert(f, replace.current);
          e.target.value = "";
        }}
      />
      <div className="writing-scroll">
        <EditorContent editor={editor} />
        {props.body.content?.length === 1 &&
          props.body.content[0]?.type === "paragraph" &&
          !props.body.content[0].content?.length && (
            <YetiMascot variant="writer" size={88} className="writer-yeti" />
          )}
        {pictures.map(({ pos, remote, missing, caption, alt }, i) => (
          <div className="picture-options" key={pos}>
            <strong>
              Image {i + 1}
              {missing ? " · Not embedded" : ""}
            </strong>
            <label>
              Caption
              <input
                value={caption}
                maxLength={1000}
                onChange={(e) => describe(pos, "caption", e.target.value)}
              />
            </label>
            <label>
              Alternative text
              <input
                value={alt}
                maxLength={500}
                onChange={(e) => describe(pos, "alt", e.target.value)}
              />
            </label>
            {missing && remote && props.retrieve && (
              <>
                <p>
                  Our server can retrieve this image from{" "}
                  {new URL(remote).hostname}. Only its URL will be sent.
                </p>
                <button
                  onClick={async () => {
                    if (
                      await ask(
                        "Send this image URL to our server for retrieval?\n" +
                          remote,
                      )
                    ) {
                      request.current?.abort();
                      request.current = new AbortController();
                      void insert(
                        props.retrieve!(remote, request.current.signal),
                        pos,
                      );
                    }
                  }}
                >
                  Retrieve image
                </button>
              </>
            )}
            <button
              onClick={() => {
                replace.current = pos;
                picker.current?.click();
              }}
            >
              Replace image
            </button>
            <button
              onClick={() =>
                editor.commands.deleteRange({ from: pos, to: pos + 1 })
              }
            >
              Omit image
            </button>
          </div>
        ))}
      </div>
      <div className="wordcount">
        Chapter {props.chapter} · {words} words · About {Math.ceil(words / 225)}{" "}
        min read
      </div>
    </>
  );
}
function pastePlain(editor: Editor, text: string) {
  if (text.length > 500000 || text.split("\n").length > 10000)
    throw new BookError("Paste a smaller section at a time.");
  editor.commands.insertContent(
    text.split(/\r?\n/).map((line) => ({
      type: "paragraph",
      content: line ? [{ type: "text", text: line }] : [],
    })),
  );
}
