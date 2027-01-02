"use client";
import { openReadingTab, receiveReadingTab } from "./readingTab";
import { coffeeUrl } from "./coffee";
import { BrandMark } from "./brand";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import Link from "next/link";
import { Suspense } from "react";
import { workspaceUrl, viewFor } from "./workflowNavigation";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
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
  Coffee,
  Heart,
  ExternalLink,
  ChevronDown,
  Search,
  type LucideIcon,
} from "lucide-react";
import { tools, groups } from "./catalogue";
import { ConsentBanner } from "./ConsentBanner";
import { monitor } from "./monitor";
import type { Creation } from "./create/draft";
import type { Session } from "./editor/session";
import type { Selection } from "./book";
import { clearEvents, record } from "./events";

import { ToolSearch } from "./search";
import { Dialog, ConfirmDialog, ask } from "./dialog";
import { Footer, labels } from "./navigation";
export type Theme = "light" | "dark" | "system";
const Appearance = createContext<{
  theme: Theme;
  change: (value: Theme) => void;
  reset: (all: boolean) => void;
  memory: boolean;
}>({ theme: "light", change: () => {}, reset: () => {}, memory: false });
export const History = createContext({ clear: () => {}, count: 0 });
export const useAppearance = () => useContext(Appearance);
export const Workspace = createContext<{
  resumeSample?: boolean;
  sampleDirty?: boolean;
  workspace?: boolean;
  discardSample: () => void;
  creation?: Creation;
  setCreation: (next?: Creation) => void;
  converted?: File;
  setConverted: (f?: File) => void;
  edit?: Session;
  setEdit: (s?: Session) => void;
  book: Selection | null;
  setBook: (value: Selection | null, confirmed?: boolean) => void;
}>({
  discardSample: () => {},
  setCreation: () => {},
  setConverted: () => {},
  setEdit: () => {},
  book: null,
  setBook: () => {},
});
export function ReadingLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
  prefetch?: false;
}) {
  const { book, edit } = useContext(Workspace);
  return (
    <Link
      href={workspaceUrl(href, book?.source)}
      prefetch={false}
      className={className}
      title="Opens in a new tab"
      aria-description="Opens in a new tab"
      onClick={(event) => {
        if (book && openReadingTab(event.currentTarget.href, book, edit))
          event.preventDefault();
      }}
    >
      {children}
    </Link>
  );
}
function useBookSession() {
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

  const replace = useCallback((next: Selection | null) => {
    select(next);
    updateEdit(undefined);
    setConverted(undefined);
  }, []);
  return { book, edit, setEdit, converted, setConverted, dirty, replace };
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<SessionShell>{children}</SessionShell>}>
      <RoutedShell>{children}</RoutedShell>
    </Suspense>
  );
}
function RoutedShell({ children }: { children: ReactNode }) {
  const params = useSearchParams();
  return (
    <SessionShell source={params.get("session")} view={params.get("view")}>
      {children}
    </SessionShell>
  );
}
function SessionShell({
  children,
  source,
  view,
}: {
  children: ReactNode;
  source?: string | null;
  view?: string | null;
}) {
  const router = useRouter();

  const [transfer, setTransfer] = useState<"waiting" | "failed">();
  const [creation, storeCreation] = useState<Creation>();
  const uploaded = useBookSession();
  const sample = useBookSession();
  const generated = useBookSession();

  const path = usePathname().replace(/\/$/, "").slice(1);
  const previousPath = useRef(path);
  const active = tools.find((t) => t.id === path);
  const inTool = active && active.group !== "Create";
  // The dashboard always shows the user's selection, even during a sample launch.
  const workspace = !!active && !!view;
  const primary = uploaded.book ? uploaded : generated;
  const session =
    !workspace || !inTool
      ? primary
      : source === "sample"
        ? sample
        : source === "generated"
          ? generated
          : uploaded;
  const { book, edit, setEdit, converted, setConverted, dirty } = session;
  useEffect(() => {
    // The Suspense fallback has no route parameters and can unmount during
    // hydration. Only the routed workspace may consume the one-time snapshot.
    if (
      active?.group !== "Read" ||
      view !== viewFor(path) ||
      location.hash !== "#reading" ||
      !window.opener
    )
      return;
    setTransfer("waiting");
    return receiveReadingTab(
      (selection, snapshot) => {
        const target =
          selection.source === "sample"
            ? sample
            : selection.source === "generated"
              ? generated
              : uploaded;
        target.replace({ ...selection, readingTab: true });
        target.setEdit(snapshot);

        setTransfer(undefined);
      },
      () => setTransfer("failed"),
    );
  }, []);
  const available =
    active?.group === "Create"
      ? !!creation
      : !!book &&
        source === book.source &&
        (!book.creator || active?.group !== "Edit");
  const valid = available && view === viewFor(path);
  useEffect(() => {
    if (
      workspace &&
      !valid &&
      transfer !== "waiting" &&
      !(location.hash === "#reading" && window.opener && !transfer)
    )
      router.replace("/" + path + "/");
  }, [workspace, valid, path, router, transfer]);
  const draftDirty = creation?.draft !== creation?.saved;
  const unsaved = uploaded.dirty || sample.dirty || draftDirty;
  function setCreation(next?: Creation) {
    if (next?.draft !== creation?.draft) generated.replace(null);
    storeCreation(next);
  }
  function discardSample() {
    sample.replace(null);
  }
  async function setBook(next: Selection | null, confirmed = false) {
    if (next?.source === "sample") {
      sample.replace(next);
      return;
    }
    if (next?.source === "generated") {
      if (next.file !== generated.book?.file) generated.replace(next);
      return;
    }
    if (
      (dirty || (book?.creator && draftDirty)) &&
      !confirmed &&
      !(await ask(
        dirty
          ? "Discard unsaved book edits? Export a copy first to keep them."
          : "Remove this generated book? Your unsaved writing draft will remain in this tab.",
      ))
    )
      return;
    if (!next) session.replace(null);
    else {
      generated.replace(null);
      uploaded.replace(next);
    }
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

  const [theme, setTheme] = useState<Theme>("light"),
    [system, setSystem] = useState(false),
    [collapsed, collapse] = useState(false),
    [folded, fold] = useState<string[]>([]),
    [memory, warn] = useState(false),
    [history, remember] = useState<string[]>([]);
  const dark = theme === "dark" || (theme === "system" && system);
  const drawer = useRef<HTMLDialogElement>(null),
    palette = useRef<HTMLDialogElement>(null);
  const [shortcut, setShortcut] = useState("Ctrl K");
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut("⌘ K");
  }, []);
  const [hint, setHint] = useState<{ text: string; top: number }>();
  function store(key: string, value?: string) {
    try {
      if (value === undefined) localStorage.removeItem("fy-" + key);
      else localStorage.setItem("fy-" + key, value);
    } catch {
      warn(true);
    }
  }
  function change(value: Theme) {
    const preferred = matchMedia("(prefers-color-scheme: dark)").matches;
    setSystem(preferred);
    setTheme(value);
    store("theme", value);
    document.documentElement.dataset.theme =
      value === "system" ? (preferred ? "dark" : "light") : value;
  }
  function updateHistory(list: string[]) {
    remember(list);
    store("search", list.length ? JSON.stringify(list) : undefined);
  }
  function reset(all: boolean) {
    change("light");
    collapse(false);
    fold([]);
    for (const k of ["theme", "rail", "groups"]) store(k);
    if (all) {
      store("metrics");
      updateHistory([]);
      clearEvents();
      storeCreation(undefined);
      uploaded.replace(null);
      generated.replace(null);
      discardSample();
    }
  }
  useEffect(monitor, []);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)"),
      wide = matchMedia("(min-width:961px)");
    function sync() {
      setSystem(media.matches);
      if (localStorageSafe() === "system")
        document.documentElement.dataset.theme = media.matches
          ? "dark"
          : "light";
    }
    function localStorageSafe() {
      try {
        return localStorage.getItem("fy-theme");
      } catch {
        return null;
      }
    }
    function close() {
      if (wide.matches) drawer.current?.close();
      setHint(undefined);
    }
    function handle(e: KeyboardEvent) {
      if (e.key === "Escape") setHint(undefined);
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !e.altKey &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        palette.current?.showModal();
      }
    }
    sync();
    try {
      const t = localStorageSafe();
      if (t === "dark" || t === "system") setTheme(t);
      collapse(localStorage.getItem("fy-rail") === "1");
      function read(key: string) {
        const list: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
        return Array.isArray(list)
          ? list.filter(
              (v): v is string => typeof v === "string" && v.length <= 100,
            )
          : [];
      }
      fold(read("fy-groups"));
      remember(read("fy-search").slice(0, 10));
    } catch {
      warn(true);
    }
    media.addEventListener("change", sync);
    wide.addEventListener("change", close);
    window.addEventListener("keydown", handle);
    return () => {
      media.removeEventListener("change", sync);
      wide.removeEventListener("change", close);
      window.removeEventListener("keydown", handle);
    };
  }, []);
  useEffect(() => {
    if (!active || active.group === "Create") {
      // Keep unfinished sample edits available for explicit resume or discard.
      if (!sample.dirty) sample.replace(null);
    }
    drawer.current?.close();
    setHint(undefined);
    if (!path || active || Object.hasOwn(labels, path)) record("page_viewed");
    if (active) record("tool_entry");

    // Initial hydration can finish between pointer down and up on a deep link.
    if (previousPath.current !== path) window.scrollTo(0, 0);
    previousPath.current = path;
  }, [path, active]);
  function navigation(mobile = false) {
    const rail = collapsed && !mobile;
    function item(
      title: string,
      Icon: LucideIcon,
      id: string,
      external?: string,
    ) {
      function hint(el: HTMLElement) {
        if (rail) setHint({ text: title, top: el.getBoundingClientRect().top });
      }
      return (
        <Link
          prefetch={false}
          key={id}
          className={external ? "coffee-link" : undefined}
          href={external ?? "/" + id}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          aria-current={path === id ? "page" : undefined}
          aria-label={title}
          onFocus={(e) => hint(e.currentTarget)}
          onMouseEnter={(e) => hint(e.currentTarget)}
          onMouseLeave={() => setHint(undefined)}
          onBlur={() => setHint(undefined)}
          onClick={() => {
            drawer.current?.close();
            if (id === "support") record("support_click");
          }}
        >
          <Icon />
          <span>{title}</span>
          {external && (
            <ExternalLink className="coffee-arrow" aria-hidden="true" />
          )}
        </Link>
      );
    }
    return (
      <>
        <div className="brand">
          <Link
            href="/"
            prefetch={false}
            aria-label="Fuzzy Yeti home"
            onClick={() => drawer.current?.close()}
          >
            <BrandMark size={32} />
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
              aria-label={rail ? "Expand navigation" : "Collapse navigation"}
              onClick={() => {
                collapse(!rail);
                store("rail", rail ? "0" : "1");
              }}
            >
              {rail ? <PanelLeftOpen /> : <PanelLeftClose />}
            </button>
          )}
        </div>
        <nav aria-label="Main navigation" onScroll={() => setHint(undefined)}>
          {item("Home", House, "")}
          {item("All Tools", LayoutGrid, "tools")}
          {groups.map((group) => {
            const expanded = rail || !folded.includes(group);
            return (
              <section key={group} aria-label={group}>
                {!rail && (
                  <button
                    className="category"
                    aria-expanded={expanded}
                    data-active={active?.group === group}
                    onClick={() => {
                      const next = expanded
                        ? [...folded, group]
                        : folded.filter((g) => g !== group);
                      fold(next);
                      store("groups", JSON.stringify(next));
                    }}
                  >
                    {group}
                    <ChevronDown />
                  </button>
                )}
                {expanded &&
                  tools
                    .filter((t) => t.group === group)
                    .map((t) => item(t.title, t.Icon, t.id))}
              </section>
            );
          })}
          <section aria-label="General">
            {item("Settings", Settings, "settings")}

            {item("Contact", MessageSquare, "contact")}
            {item("Support Fuzzy Yeti", Heart, "support")}
            {coffeeUrl && item("Buy me a coffee", Coffee, "coffee", coffeeUrl)}
          </section>
        </nav>
      </>
    );
  }
  return (
    <Workspace.Provider
      value={{
        resumeSample: !!sample.book,
        sampleDirty: sample.dirty,
        workspace: workspace && valid,
        discardSample,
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
      <Appearance.Provider value={{ theme, change, reset, memory }}>
        <History.Provider
          value={{ clear: () => updateHistory([]), count: history.length }}
        >
          <div className={"shell" + (collapsed ? " slim" : "")}>
            <a className="skip" href="#main">
              Skip to content
            </a>
            <aside>{navigation()}</aside>
            {hint && (
              <span
                className="rail-tip"
                role="tooltip"
                style={{ top: hint.top }}
              >
                {hint.text}
              </span>
            )}
            <Dialog className="drawer" ref={drawer} aria-label="Navigation">
              {navigation(true)}
            </Dialog>
            <div className="content">
              <div className="topbar">
                <button
                  className="mobilemenu"
                  aria-label="Open navigation"
                  onClick={(e) => {
                    e.currentTarget.focus();
                    drawer.current?.showModal();
                  }}
                >
                  <Menu />
                </button>
                <Link prefetch={false} className="mobilebrand" href="/">
                  <BrandMark size={28} />
                  Fuzzy Yeti
                </Link>
                <div className="crumb">
                  <span>
                    <Link prefetch={false} href="/">
                      Home
                    </Link>{" "}
                    &nbsp; / &nbsp;
                  </span>
                  {active?.title ?? labels[path] ?? "Home"}
                </div>
                <button
                  className="finder"
                  aria-label="Search tools and pages"
                  aria-keyshortcuts="Control+k Meta+k"
                  onClick={(e) => {
                    e.currentTarget.focus();
                    palette.current?.showModal();
                  }}
                >
                  <Search />
                  <span>Search tools and pages</span>
                  <kbd>{shortcut}</kbd>
                </button>
                <button
                  className="theme-button"
                  role="switch"
                  aria-checked={dark}
                  aria-label="Dark theme"
                  onClick={() => change(dark ? "light" : "dark")}
                >
                  {dark ? <Moon /> : <Sun />}
                </button>
                <Link
                  prefetch={false}
                  href="/settings"
                  aria-label="Open settings"
                >
                  <Settings />
                </Link>
              </div>
              <main id="main" tabIndex={-1}>
                {transfer === "waiting" ? (
                  <p role="status">Opening book locally…</p>
                ) : (
                  <>
                    {transfer === "failed" && (
                      <p role="alert">
                        The book could not be opened. Try again from the
                        original tab or choose the file here.
                      </p>
                    )}
                    {children}
                  </>
                )}
              </main>
              <Footer />
            </div>
            <ToolSearch
              dialog={palette}
              history={history}
              update={updateHistory}
            />
            <ConfirmDialog />
            {!transfer &&
              !workspace &&
              (active ||
                ["", "tools", "about", "help", "support"].includes(path)) && (
                <ConsentBanner />
              )}
          </div>
        </History.Provider>
      </Appearance.Provider>
    </Workspace.Provider>
  );
}
