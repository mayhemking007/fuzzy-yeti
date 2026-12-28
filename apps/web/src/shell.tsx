"use client";
import { Feedback } from "./feedback";
import { CircleHelp, Heart } from "lucide-react";
import { TelemetrySettings, monitor } from "./monitor";
import {
  createContext,
  useCallback,
  useState,
  useRef,
  useEffect,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  House,
  LayoutGrid,
  Settings,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Sun,
  Moon,
  BookOpen,
  type LucideIcon,
} from "lucide-react";
import { tools } from "./catalogue";
import type { Creation } from "./create/draft";
import type { Session } from "./editor/session";
import type { Selection } from "./book";
import { clearEvents, record } from "./events";
import { clearReader } from "./reader/preferences";

export const Workspace = createContext<{
  creation?: Creation;
  setCreation: (next?: Creation) => void;
  converted?: File;
  setConverted: (f?: File) => void;
  edit?: Session;
  setEdit: (s?: Session) => void;
  book: Selection | null;
  setBook: (value: Selection | null) => void;
}>({
  setCreation: () => {},
  setConverted: () => {},
  setEdit: () => {},
  book: null,
  setBook: () => {},
});
export function Shell({ children }: { children: ReactNode }) {
  const [creation, storeCreation] = useState<Creation>();
  function setCreation(next?: Creation) {
    if (book?.creator && next?.draft !== creation?.draft) {
      select(null);
      setConverted(undefined);
    }
    storeCreation(next);
  }
  const [book, select] = useState<Selection | null>(null);
  const [edit, updateEdit] = useState<Session>();
  const [converted, setConverted] = useState<File>();
  const current = edit?.current === edit?.initial ? undefined : edit?.current;
  const setEdit = useCallback(
    (next?: Session) => {
      if (
        (next?.current !== next?.initial ? next?.current : undefined) !==
        current
      )
        setConverted(undefined);
      updateEdit(next);
    },
    [current],
  );
  const dirty = edit?.current !== edit?.saved;
  const unsaved = dirty || creation?.draft !== creation?.saved;
  function setBook(next: Selection | null) {
    if (
      dirty &&
      !confirm("Discard unsaved book edits? Export a copy first to keep them.")
    )
      return;
    setEdit(undefined);
    setConverted(undefined);
    select(next);
  }
  useEffect(() => {
    if (!unsaved) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);
  const [dark, setDark] = useState(false),
    [collapsed, collapse] = useState(false),
    [memoryOnly, memory] = useState(false);
  const [resetCount, resetMetrics] = useState(0);
  const [panel, show] = useState("Settings");
  const trigger = useRef<HTMLButtonElement | null>(null);
  const drawer = useRef<HTMLDialogElement>(null),
    modal = useRef<HTMLDialogElement>(null);
  const path = usePathname().replace(/\/$/, "");
  useEffect(() => {
    try {
      setDark(localStorage.getItem("fy-theme") === "dark");
    } catch {
      memory(true);
    }
    const wide = matchMedia("(min-width: 961px)");
    const close = () => drawer.current?.close();
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);
  useEffect(monitor, []);
  useEffect(() => {
    if (tools.some((t) => "/" + t.id === path)) record("tool_entry");
  }, [path]);
  function change(value: boolean, reset = false) {
    setDark(value);
    try {
      if (reset) localStorage.removeItem("fy-theme");
      else localStorage.setItem("fy-theme", value ? "dark" : "light");
      memory(false);
    } catch {
      memory(true);
    }
  }
  function open(name: string) {
    drawer.current?.close();
    show(name);

    if (name === "Feedback") record("feedback_opened");
    modal.current?.showModal();
  }
  function item(title: string, Icon: LucideIcon, id: string) {
    return (
      <Link
        prefetch={false}
        key={id}
        href={"/" + id}
        aria-current={path === (id ? "/" + id : "") ? "page" : undefined}
        title={title}
        aria-label={title}
        onClick={() => drawer.current?.close()}
      >
        <Icon />
        <span>{title}</span>
      </Link>
    );
  }
  function navigation(mobile = false) {
    return (
      <>
        <div className="brand">
          <Link
            prefetch={false}
            href="/"
            onClick={() => drawer.current?.close()}
            aria-label="Fuzzy Yeti home"
          >
            <BookOpen />
            <span>Fuzzy Yeti</span>
          </Link>
          {mobile ? (
            <button
              aria-label="Close navigation"
              onClick={() => drawer.current?.close()}
            >
              <X />
            </button>
          ) : (
            <button
              title={collapsed ? "Expand navigation" : "Collapse navigation"}
              aria-label={
                collapsed ? "Expand navigation" : "Collapse navigation"
              }
              onClick={() => collapse(!collapsed)}
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </button>
          )}
        </div>
        <nav aria-label="Workshop">
          {item("Home", House, "")}
          {item("All tools", LayoutGrid, "tools")}
          {["Read", "Edit", "Create", "Convert"].map((group) => (
            <div key={group}>
              <h2>{group}</h2>
              {tools
                .filter((t) => t.group === group)
                .map((t) => item(t.title, t.Icon, t.id))}
            </div>
          ))}
          {item("Help", CircleHelp, "help")}
          {item("Support", Heart, "support")}
        </nav>
        <footer>
          {(
            [
              ["Feedback", MessageSquare],
              ["Settings", Settings],
            ] as const
          ).map(([label, Icon]) => (
            <button
              key={label}
              title={label}
              aria-label={label}
              onClick={(e) => {
                trigger.current = mobile
                  ? document.querySelector<HTMLButtonElement>(
                      'button[aria-label="Open navigation"]',
                    )
                  : e.currentTarget;
                open(label);
              }}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
        </footer>
      </>
    );
  }
  return (
    <Workspace.Provider
      value={{
        creation,
        setCreation,
        book,
        setBook,
        edit,
        setEdit,
        converted,
        setConverted,
      }}
    >
      <div
        className={"shell" + (collapsed ? " slim" : "")}
        data-theme={dark ? "dark" : "light"}
      >
        <a className="skip" href="#main">
          Skip to content
        </a>
        <aside>{navigation()}</aside>
        <dialog className="drawer" ref={drawer} aria-label="Navigation">
          {navigation(true)}
        </dialog>
        <div className="content">
          <div className="mobilebar">
            <button
              aria-label="Open navigation"
              onClick={(event) => {
                event.currentTarget.focus();
                drawer.current?.showModal();
              }}
            >
              <Menu />
            </button>
            <Link prefetch={false} href="/">
              Fuzzy Yeti
            </Link>
          </div>
          <div
            className="switcher"
            role="group"
            aria-label="Application appearance"
          >
            {[false, true].map((value) => (
              <button
                key={String(value)}
                aria-label={value ? "Dark theme" : "Light theme"}
                aria-pressed={dark === value}
                onClick={() => change(value)}
              >
                {value ? <Moon /> : <Sun />}
              </button>
            ))}
          </div>
          <main id="main" tabIndex={-1}>
            {children}
            <div className="endlinks">
              {["help", "privacy", "terms", "licenses"].map((id) => (
                <Link prefetch={false} key={id} href={"/" + id}>
                  {id[0]?.toUpperCase() + id.slice(1)}
                </Link>
              ))}
            </div>
          </main>
        </div>
        <dialog
          onClose={() => trigger.current?.focus()}
          ref={modal}
          className="modal"
          aria-labelledby="dialog-title"
        >
          <div className="flex items-center justify-between">
            <h2 id="dialog-title">{panel}</h2>
            <button
              aria-label="Close dialog"
              onClick={() => modal.current?.close()}
            >
              <X />
            </button>
          </div>
          {panel === "Settings" ? (
            <>
              <p>
                Appearance: {dark ? "Dark" : "Light"}.{" "}
                {memoryOnly
                  ? "Preferences cannot be saved in this browser."
                  : "This browser saves your theme, reading preferences and book positions."}
              </p>
              <p>
                Books and writing drafts stay in this tab until you reload or
                clear them.
              </p>
              <TelemetrySettings key={resetCount} />
              <button
                className="primary"
                onClick={() => {
                  if (
                    (book || creation) &&
                    !confirm(
                      unsaved
                        ? "Discard unsaved edits and writing drafts, and clear your book and preferences?"
                        : "Clear your book selection and preferences?",
                    )
                  )
                    return;
                  setConverted(undefined);
                  storeCreation(undefined);
                  select(null);
                  setEdit(undefined);
                  clearEvents();
                  try {
                    localStorage.removeItem("fy-metrics");
                    clearReader();
                  } catch {
                    memory(true);
                  }
                  change(false, true);
                  resetMetrics((n) => n + 1);
                  modal.current?.close();
                }}
              >
                Clear local data
              </button>
            </>
          ) : (
            <Feedback />
          )}
        </dialog>
      </div>
    </Workspace.Provider>
  );
}
