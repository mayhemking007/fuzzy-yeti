import { Workspace } from "../shell";
import { Dialog } from "../dialog";
import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  BookMarked,
  Tablet,
  Smartphone,
  Monitor,
  List,
  RotateCcw,
  Minus,
  Plus,
  X,
  Settings2,
  PanelLeft,
  PanelRight,
  Info,
  RectangleVertical,
  RectangleHorizontal,
} from "lucide-react";
import type { Book } from "@fuzzy-yeti/epub-core";
import { record } from "../events";
import {
  categories,
  presets,
  presetDefaults,
  viewport,
  type Preset,
} from "./presets";
import type { PreviewSession, View } from "./session";
import { DeviceFrame } from "./DeviceFrame";
import "./preview.css";

const icons = {
  Kobo: BookOpen,
  Kindle: BookMarked,
  Mobile: Smartphone,
  Tablet,
  Desktop: Monitor,
};
type Props = {
  creator?: string;
  converted: boolean;
  edited: boolean;
  book: Book;
  file: File;
  session: PreviewSession;
  surface: ReactNode;
  turns: ReactNode;
  controls: ReactNode;
  contents: ReactNode;
  chapter: string;
  openContents: () => void;
  warning: boolean;
  reset: () => void;
};
export function DevicePreview({
  creator,
  converted,
  edited,
  book,
  file,
  session,
  surface,
  turns,
  controls,
  contents,
  chapter,
  openContents,
  warning,
  reset,
}: Props) {
  const readingTab = useContext(Workspace).book?.readingTab;
  const [left, setLeft] = useState(true),
    [right, setRight] = useState(true);
  const [view, setView] = useState(session.view);
  const { device, landscape, grayscale, zoom, cover } = view;
  const { width, height } = viewport(device, landscape);
  function update(change: Partial<View>) {
    session.view = { ...view, ...change };
    setView(session.view);
  }
  function select(model: Preset) {
    if (model === device) return;
    update(presetDefaults(model));
    record("preview_device_changed");
  }
  const popup = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<"Device" | "Display">("Device");
  function show(which: "Device" | "Display") {
    setPanel(which);
    popup.current?.showModal();
  }
  useEffect(() => {
    const wide = matchMedia("(min-width: 1001px)");
    const close = () => popup.current?.close();
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);
  const deviceControls = (
    <>
      <h3>Device</h3>
      <div className="models">
        {presets
          .filter((p) => p.category === device.category)
          .map((model) => (
            <button
              key={model.name}
              aria-pressed={device === model}
              onClick={() => select(model)}
            >
              {model.name}
            </button>
          ))}
      </div>
      {device.category !== "Desktop" && (
        <fieldset>
          <legend>Orientation</legend>
          <div className="choices">
            {[false, true].map((horizontal) => (
              <button
                key={String(horizontal)}
                aria-pressed={horizontal === landscape}
                onClick={() => {
                  update({ landscape: horizontal, zoom: 1 });
                  record("preview_orientation_changed");
                }}
              >
                {horizontal ? <RectangleHorizontal /> : <RectangleVertical />}
                {horizontal ? "Landscape" : "Portrait"}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div className="mode-picker">
        <fieldset>
          <legend>Preview</legend>
          <div className="choices">
            <button
              aria-pressed={!cover}
              onClick={() => update({ cover: false })}
            >
              Book
            </button>
            <button
              aria-pressed={cover}
              onClick={() => {
                update({ cover: true });
                record("preview_cover_opened");
              }}
            >
              Cover
            </button>
          </div>
        </fieldset>
        <button
          className="outline-control"
          onClick={() => {
            popup.current?.close();
            update({ cover: false });
            openContents();
          }}
        >
          <List />
          Contents
        </button>
      </div>
    </>
  );
  const displayControls = (
    <>
      <h3>Display</h3>
      <label className="gray-control">
        <input
          type="checkbox"
          checked={grayscale}
          onChange={() => {
            update({ grayscale: !grayscale });
            record("preview_grayscale_toggled");
          }}
        />
        Grayscale
      </label>
      {!cover && <div className="options">{controls}</div>}
      <button
        className="outline-control"
        onClick={() => {
          update(presetDefaults(device));
          reset();
        }}
      >
        <RotateCcw />
        Reset settings
      </button>
      <p>Changes apply only to this preview.</p>
    </>
  );
  return (
    <div className="preview" data-paper={session.settings.appearance}>
      <header className="preview-head">
        <Link
          onClick={
            readingTab
              ? (e) => {
                  e.preventDefault();
                  window.close();
                }
              : undefined
          }
          href={
            converted
              ? "/epub-to-kepub/"
              : creator
                ? "/" + creator + "/"
                : edited
                  ? "/edit-epub-metadata/"
                  : "/"
          }
          prefetch={false}
          aria-label={
            converted
              ? "Back to converter"
              : creator
                ? "Return to writing"
                : edited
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
                : edited
                  ? "Editor"
                  : "Workshop"}
          </span>
        </Link>
        <div>
          <h2>{book.title}</h2>
          <span>{file.name}</span>
        </div>
        <Link
          href={
            converted
              ? "/kepub-reader/?converted=1"
              : /\.kepub(\.epub)?$/i.test(file.name)
                ? "/kepub-reader/"
                : "/epub-reader/"
          }
          prefetch={false}
          aria-label="Read book"
        >
          <BookOpen />
          Read
        </Link>
      </header>
      <div className="family">
        <h1>Device Preview</h1>
        <div role="group" aria-label="Device family">
          {categories.map((c) => {
            const Icon = icons[c];
            return (
              <button
                key={c}
                aria-pressed={c === device.category}
                onClick={() => {
                  if (device.category !== c)
                    select(presets.find((p) => p.category === c)!);
                }}
              >
                <Icon />
                {c}
              </button>
            );
          })}
        </div>
      </div>
      <div className="compact-controls">
        <button onClick={() => show("Device")}>
          <PanelLeft />
          {device.name}
        </button>
        <button onClick={() => show("Display")}>
          <Settings2 />
          Display
        </button>
      </div>
      <div className="bench" data-left={left} data-right={right}>
        <section id="device-options" className="preview-panel">
          {deviceControls}
        </section>
        <div className="canvas">
          <div className="frame-tools">
            <button
              className="panel-toggle"
              aria-expanded={left}
              aria-controls="device-options"
              aria-label="Device panel"
              title={left ? "Hide device panel" : "Show device panel"}
              onClick={() => setLeft(!left)}
            >
              <PanelLeft />
            </button>
            <span title="Simulated viewport in CSS pixels">
              {device.name} · {width} × {height} CSS px
            </span>
            <div>
              <button
                title="Zoom out"
                aria-label="Zoom out"
                disabled={zoom <= 0.5}
                onClick={() => update({ zoom: zoom - 0.25 })}
              >
                <Minus />
              </button>
              <button
                aria-label="Fit to screen"
                title="Fit to screen"
                onClick={() => update({ zoom: 1 })}
              >
                {zoom === 1 ? "Fit" : Math.round(zoom * 100) + "%"}
              </button>
              <button
                title="Zoom in"
                aria-label="Zoom in"
                disabled={zoom >= 3}
                onClick={() => update({ zoom: zoom + 0.25 })}
              >
                <Plus />
              </button>
            </div>
            <button
              className="panel-toggle"
              aria-expanded={right}
              aria-controls="display-options"
              aria-label="Display panel"
              title={right ? "Hide display panel" : "Show display panel"}
              onClick={() => setRight(!right)}
            >
              <PanelRight />
            </button>
          </div>
          <DeviceFrame book={book} view={view} surface={surface} />
          {cover ? (
            <button
              className="to-text"
              onClick={() => update({ cover: false })}
            >
              Return to book
            </button>
          ) : (
            <>
              <div className="preview-chapter">
                {warning ? "Some images unavailable · " : ""}
                {chapter}
              </div>
              {turns}
            </>
          )}
        </div>
        <section id="display-options" className="preview-panel">
          {displayControls}
        </section>
      </div>
      <div className="disclaimer">
        <Info />
        Approximate device preview. Actual device rendering may vary.
      </div>
      <Dialog
        className="modal preview-panel"
        ref={popup}
        aria-label={panel + " controls"}
      >
        <button
          aria-label="Close panel"
          className="close-preview"
          onClick={() => popup.current?.close()}
        >
          <X />
        </button>
        {panel === "Device" ? deviceControls : displayControls}
        <button className="primary" onClick={() => popup.current?.close()}>
          Done
        </button>
      </Dialog>
      {contents}
    </div>
  );
}
