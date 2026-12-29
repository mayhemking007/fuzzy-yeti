"use client";
import { useContext, useEffect, useState } from "react";
import {
  defaults,
  preferences,
  fonts,
  appearances,
  layouts,
  clearReader,
  save,
  type Preferences,
} from "./reader/preferences";
import { previewFor } from "./preview/session";
import { History, useAppearance, Workspace } from "./shell";
import { TelemetrySettings } from "./monitor";
import { ask } from "./dialog";
export function SettingsPage() {
  const { theme, change, reset, memory } = useAppearance();
  const history = useContext(History);
  const { book, converted } = useContext(Workspace);
  const [p, update] = useState(defaults),
    [status, tell] = useState(""),
    [generation, bump] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    update(preferences());
    setReady(true);
  }, []);
  function modify(value: Partial<Preferences>) {
    const next = { ...p, ...value };
    update(next);
    tell(
      save("settings", next) ? "" : "Reading preferences could not be saved.",
    );
  }
  const actions = [
    [
      "Clear search history",
      "Remove recent tool and page searches.",
      () => history.clear(),
    ],
    [
      "Clear saved reading progress",
      "Forget saved book positions in this browser.",
      () => {
        for (const file of [book?.file, converted])
          if (file) delete previewFor(file).mark;
        clearReader("progress");
      },
    ],
    [
      "Reset reading preferences",
      "Restore reading appearance, type and layout defaults.",
      () => {
        clearReader("preferences");
        update(defaults);
      },
    ],
    [
      "Reset application preferences",
      "Restore light mode and expanded navigation.",
      () => reset(false),
    ],
    [
      "Clear all Fuzzy Yeti local data",
      "Remove the active book, unsaved work, searches, progress, preferences and analytics consent. Downloads stay on your device.",
      () => {
        reset(true);
        update(defaults);
        bump((n) => n + 1);
        clearReader();
      },
    ],
  ] as const;
  return (
    <div className="preferences">
      <h1>Settings</h1>
      <p className="intro">
        Changes are saved automatically in this browser when storage is
        available.
      </p>
      <nav aria-label="Settings sections">
        <a href="#appearance">Appearance</a>
        <a href="#reading">Reading preferences</a>
        <a href="#privacy">Privacy and local data</a>
        <a href="#about">About Fuzzy Yeti</a>
      </nav>
      <section tabIndex={-1} id="appearance">
        <h2>Appearance</h2>
        <div className="filters">
          {(["light", "dark", "system"] as const).map((t) => (
            <button
              key={t}
              disabled={!ready}
              aria-pressed={t === theme}
              onClick={() => change(t)}
            >
              {t[0]!.toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <p>
          System follows your device. The toolbar switch selects light or dark
          directly.
        </p>
      </section>
      <section tabIndex={-1} id="reading">
        <h2>Reading preferences</h2>
        <p>These settings affect the reader only.</p>
        <div className="reader-options">
          {(
            [
              ["appearance", "Reading theme", appearances],
              ["layout", "Reading layout", layouts],
              ["font", "Font family", fonts],
              ["mode", "Reading mode", ["Pages", "Scroll"]],
            ] as const
          ).map(([key, title, values]) => (
            <label key={key}>
              {title}
              <select
                value={p[key]}
                onChange={(e) => modify({ [key]: e.target.value })}
              >
                {values.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          ))}
          {(
            [
              ["width", "Reading width (px)", 540, 1080, 20],
              ["size", "Font size", 14, 34, 1],
              ["spacing", "Line spacing", 1.2, 2.4, 0.1],
              ["margin", "Margins", 2, 18, 1],
            ] as const
          ).map(([key, title, min, max, step]) => (
            <label key={key}>
              {title} · {p[key]}
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={p[key]}
                onChange={(e) => modify({ [key]: Number(e.target.value) })}
              />
            </label>
          ))}
        </div>
      </section>
      <section tabIndex={-1} id="privacy">
        <h2>Privacy and local data</h2>
        <TelemetrySettings key={generation} />
        {actions.map(([name, detail, run]) => (
          <div className="reset-row" key={name}>
            <div>
              <strong>{name}</strong>
              <p>{detail}</p>
            </div>
            <button
              aria-label={name}
              className="secondary"
              onClick={async () => {
                if (await ask(detail, name)) {
                  try {
                    run();
                    tell("Completed — " + name.toLowerCase() + ".");
                  } catch {
                    tell("Some stored data could not be removed.");
                  }
                }
              }}
            >
              {name.split(" ")[0]}
            </button>
          </div>
        ))}
      </section>
      <div role="status" className="message">
        {memory
          ? "Browser storage is unavailable. Some changes may last only for this tab."
          : status}
      </div>
      <section tabIndex={-1} id="about">
        <h2>About Fuzzy Yeti</h2>
        <p>
          Books and drafts stay in this tab until you reload or close it.
          Article imports send the requested address to our server. Downloads
          are separate copies.
        </p>
      </section>
    </div>
  );
}
