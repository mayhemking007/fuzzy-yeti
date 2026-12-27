import type { Book, Target } from "@fuzzy-yeti/epub-core";
import { gutter, populate } from "./content";
import type { Preferences } from "./preferences";
export type Mark = { block: number; part: number; end: number };
export const beginning: Mark = { block: 0, part: 0, end: 0 };

export type Location = {
  start: boolean;
  end: boolean;
  chapter: number;
  page: number;
  pages: number;
  percent: number;
};
export function mount(
  book: Book,
  doc: Document,
  initial: Preferences,
  onLocation: (v: Location) => void,
  startMark: Mark,
  remember: (mark: Mark) => void,
  onFocusExit: () => void,
) {
  const { main, anchors, articles, blocks, dispose, omitted } = populate(
    book,
    doc,
    go,
  );
  const window = doc.defaultView!;
  let paged = true,
    frame = 0,
    closed = false;
  let mark = startMark;
  if (
    !Number.isInteger(mark.block) ||
    !blocks[mark.block] ||
    !(mark.part >= 0 && mark.part <= 1)
  )
    mark = { block: 0, part: 0, end: 0 };
  const extent = () =>
    Math.max(
      1,
      paged ? main.getBoundingClientRect().width + gutter : main.clientHeight,
    );
  let lastOffset = 0;
  const offset = () => (paged ? main.scrollLeft : main.scrollTop);
  const length = () => (paged ? main.scrollWidth + gutter : main.scrollHeight);
  function position(el: HTMLElement, end = false) {
    const rect = el.getBoundingClientRect(),
      box = main.getBoundingClientRect();
    return paged
      ? (end ? rect.right : rect.left) - box.left + offset()
      : (end ? rect.bottom : rect.top) - box.top + offset();
  }
  function move(value: number, keepAnchor = false) {
    if (paged)
      main.scrollLeft = Math.max(0, Math.round(value / extent()) * extent());
    else main.scrollTop = value;
    update(keepAnchor);
  }
  function update(keepAnchor = false) {
    if (closed || !main.clientWidth) return;
    const start = offset(),
      span = extent();
    const end = start + span >= length() - 1;
    lastOffset = start;
    let chapter = 0;
    while (
      chapter + 1 < articles.length &&
      position(articles[chapter + 1]) <=
        (end && !paged ? start + span - 1 : start + 1)
    )
      chapter++;
    // Use the first visible block as an anchor across viewport and type changes.
    let lo = 0,
      hi = blocks.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (position(blocks[mid], true) <= start + 1) lo = mid + 1;
      else hi = mid;
    }
    const el = blocks[lo],
      first = position(el);
    const part = Math.max(
      0,
      Math.min(1, (start - first) / Math.max(1, position(el, true) - first)),
    );
    // Retain explicit chapter/fragment destinations even if the browser
    // lays them out partway down a column or snaps to an earlier block.
    if (!keepAnchor) mark = { block: lo, part, end: Number(end && start > 1) };
    else
      chapter = Number(
        blocks[mark.block].closest("article")?.dataset.chapter ?? chapter,
      );
    remember(mark);
    onLocation({
      start: start <= 1,
      end,
      chapter,
      page: Math.round(start / span) + 1,
      pages: Math.max(1, Math.round(length() / span)),
      percent: end
        ? 100
        : Math.min(
            99,
            Math.round(((start + span) * 100) / Math.max(span, length())),
          ),
    });
  }
  function resume() {
    if (closed) return;
    if (mark.end === 1) return move(length(), true);
    const el = blocks[mark.block],
      first = position(el);
    move(first + (position(el, true) - first) * mark.part, true);
  }
  function apply(p: Preferences) {
    paged = p.mode === "Pages";
    main.classList.toggle("pages", paged);
    const css = doc.body.style;
    css.setProperty(
      "--font",
      p.font === "Publisher"
        ? "Publisher,serif"
        : p.font === "Serif"
          ? "Georgia,serif"
          : p.font === "Literata"
            ? "Literata,serif"
            : "system-ui,sans-serif",
    );
    css.setProperty("--size", p.size + "px");
    css.setProperty("--spacing", String(p.spacing));
    css.setProperty("--margin", p.margin + "%");
    css.color =
      p.appearance === "Dark"
        ? "#ebe9dd"
        : p.appearance === "Sepia"
          ? "#493629"
          : "#25372d";
    main.scrollTop = 0;
    main.scrollLeft = 0;
    resume();
  }
  function go(t: Target) {
    const el = anchors.get(t.index + "#" + t.fragment) ?? articles[t.index];
    if (!el) return;
    const block = blocks.findIndex(
      (b) => el === b || el.contains(b) || b.contains(el),
    );
    if (block >= 0) mark = { block, part: 0, end: 0 };
    move(position(el), block >= 0);
  }
  function turn(direction: number) {
    move(offset() + direction * extent() * (paged ? 1 : 0.88));
  }
  function key(e: KeyboardEvent) {
    if (
      doc.defaultView?.frameElement?.closest("[inert]") ||
      document.querySelector("dialog[open]")
    )
      return;
    if (e.key === "Escape") onFocusExit();
    if (
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement
    )
      return;
    if (["ArrowRight", "PageDown", "ArrowLeft", "PageUp"].includes(e.key)) {
      e.preventDefault();
      turn(["ArrowRight", "PageDown"].includes(e.key) ? 1 : -1);
    }
  }
  function scroll() {
    window.cancelAnimationFrame(frame);
    frame = window.requestAnimationFrame(() => {
      if (Math.abs(offset() - lastOffset) > 1) update();
    });
  }
  let touch = 0;
  main.ontouchstart = (e) => {
    touch = e.touches[0].clientX;
  };
  main.ontouchend = (e) => {
    const dx = e.changedTouches[0].clientX - touch;
    if (paged && Math.abs(dx) > 50 && !window.getSelection()?.toString())
      turn(dx < 0 ? 1 : -1);
  };
  apply(initial);
  const observer = new ResizeObserver(resume);
  observer.observe(main);
  doc.fonts.addEventListener("loadingdone", resume);
  main.addEventListener("load", resume, true);
  main.addEventListener("scroll", scroll);
  doc.addEventListener("keydown", key);
  globalThis.addEventListener("keydown", key);
  return {
    go,
    turn,
    apply,
    omitted,
    destroy() {
      closed = true;
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      doc.fonts.removeEventListener("loadingdone", resume);
      main.removeEventListener("load", resume, true);
      main.removeEventListener("scroll", scroll);
      doc.removeEventListener("keydown", key);
      globalThis.removeEventListener("keydown", key);
      dispose();
    },
  };
}
