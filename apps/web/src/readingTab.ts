import type { Selection } from "./book";
import type { Session } from "./editor/session";
import { previewFor, type PreviewSession } from "./preview/session";

type Snapshot = {
  book: Selection;
  draft?: Session["current"];
  preview: PreviewSession;
};

// Only the tab opened by this click can request its in-memory snapshot.
export function openReadingTab(href: string, book: Selection, edit?: Session) {
  const tab = window.open(href.replace(/\/?$/, "/") + "#reading", "_blank");
  if (!tab) return false;
  const timer = setTimeout(cleanup, 30000);
  function cleanup() {
    clearTimeout(timer);
    window.removeEventListener("message", send);
  }
  function send(event: MessageEvent) {
    if (
      event.origin !== location.origin ||
      event.source !== tab ||
      event.data !== "fy:reading-ready" ||
      !event.ports[0]
    )
      return;
    cleanup();
    const port = event.ports[0];
    port.postMessage({
      book,
      draft: edit?.current !== edit?.initial ? edit?.current : undefined,
      preview: previewFor(book.file),
    } satisfies Snapshot);
    port.close();
  }
  window.addEventListener("message", send);
  return true;
}

export function receiveReadingTab(
  accept: (book: Selection, edit?: Session) => void,
  failed: () => void,
) {
  const opener = window.opener;
  if (!opener || location.hash !== "#reading") return;
  const channel = new MessageChannel();
  const controller = new AbortController();
  const timer = setTimeout(() => {
    stop();
    failed();
  }, 30000);
  function stop() {
    clearTimeout(timer);
    channel.port1.close();
    controller.abort();
  }
  channel.port1.onmessage = async ({ data }: { data: Snapshot }) => {
    const { book, draft, preview } = data;
    try {
      Object.assign(previewFor(book.file), preview);
      let edit: Session | undefined;
      if (draft) {
        const [{ openBook }, { startEditing }] = await Promise.all([
          import("@fuzzy-yeti/epub-core"),
          import("@fuzzy-yeti/epub-core/edit"),
        ]);
        const source = await openBook(book.file, controller.signal);
        edit = {
          source,
          ...startEditing(source),
          current: draft,
          saved: draft,
          history: [],
        };
      }
      if (!controller.signal.aborted) accept(book, edit);
    } catch {
      if (!controller.signal.aborted) failed();
    } finally {
      stop();
    }
  };
  // Defer until after React's development-only effect cleanup.
  queueMicrotask(() => {
    if (controller.signal.aborted) return;
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search,
    );
    opener.postMessage("fy:reading-ready", location.origin, [channel.port2]);
    window.opener = null;
  });
  return stop;
}
