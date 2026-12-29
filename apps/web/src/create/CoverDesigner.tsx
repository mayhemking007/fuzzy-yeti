import { useState, useEffect, useRef } from "react";
import { Download, X } from "lucide-react";
import { Dialog } from "../dialog";
import { drawCover, templates, type Template } from "./drawCover";
import "../covers.css";

export function CoverDesigner({
  title,
  author,
  apply,
}: {
  title: string;
  author: string;
  apply: (blob: File) => boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [style, choose] = useState<Template>(templates[0]);
  const [brand, brandChange] = useState(true);
  const [name, setName] = useState(title),
    [by, setBy] = useState(author);
  const [result, setResult] = useState<{ file: File; url: string }>();
  const [error, fail] = useState("");
  useEffect(() => {
    if (!open || !name.trim()) return;
    if (name.length > 200 || by.length > 200) return;
    let active = true,
      url = "";
    const timer = setTimeout(() => {
      drawCover(name, by, style, brand)
        .then((blob) => {
          if (!active) return;
          const file = new File([blob], "cover.jpg", { type: blob.type });
          url = URL.createObjectURL(file);
          setResult({ file, url });
        })
        .catch(() => {
          if (active)
            fail(
              "Could not generate this cover. Try shorter text or another template.",
            );
        });
    }, 120);
    return () => {
      active = false;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, name, by, style, brand]);
  function refresh() {
    fail("");
    setResult(undefined);
  }
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setName(title);
          setBy(author);
          refresh();
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        Generate cover
      </button>
      <Dialog
        ref={dialog}
        className="modal cover-designer"
        aria-label="Design your cover"
        onClose={() => {
          setOpen(false);
          refresh();
        }}
      >
        <div className="cover-heading">
          <h2>Design your cover</h2>
          <button
            aria-label="Close designer"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className="designer-grid">
          <div className="cover-proof">
            {result ? (
              <img src={result.url} alt="Generated cover preview" />
            ) : (
              <p role="status">
                {error ||
                  (name.length > 200 || by.length > 200
                    ? "Shorten the cover title and author to 200 characters each."
                    : !name.trim()
                      ? "Enter a cover title"
                      : "Preparing cover…")}
              </p>
            )}
          </div>
          <div>
            <label>
              Cover title
              <input
                maxLength={200}
                value={name}
                onChange={(e) => {
                  refresh();
                  setName(e.target.value);
                }}
              />
            </label>
            <label>
              Cover author
              <input
                maxLength={200}
                value={by}
                onChange={(e) => {
                  refresh();
                  setBy(e.target.value);
                }}
              />
            </label>
            <p>Cover text only. Book details stay unchanged.</p>
            <label>
              Template
              <select
                value={style}
                onChange={(e) => {
                  refresh();
                  choose(e.target.value as Template);
                }}
              >
                {templates.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="imprint">
              <input
                type="checkbox"
                checked={brand}
                onChange={(e) => {
                  refresh();
                  brandChange(e.target.checked);
                }}
              />
              Include Fuzzy Yeti imprint
            </label>
            <div className="cover-actions">
              <button
                className="primary"
                disabled={!result}
                onClick={() => {
                  if (result) {
                    apply(result.file);
                    dialog.current?.close();
                  }
                }}
              >
                Apply cover
              </button>
              {result && (
                <a download="cover.jpg" href={result.url}>
                  <Download />
                  Download cover
                </a>
              )}
            </div>
          </div>
        </div>
      </Dialog>
    </>
  );
}
