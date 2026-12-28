import type { Book, Target } from "@fuzzy-yeti/epub-core";
import { gutter, populate } from "./content";
import type { Preferences } from "./preferences";
export type Mark = {
  block: number;
  part: number;
  end: number;
  character?: number;
  section?: number;
  local?: number;
};
export const beginning: Mark = { block: 0, part: 0, end: 0 };

export type Location = {
  start: boolean;
  end: boolean;
  chapter: number;
  page: number;
  pages: number;
  percent: number;
  fraction: number;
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
  const { main, anchors, articles, blocks, starts, dispose, omitted } =
    populate(book, doc, go);
  const window = doc.defaultView!;
  let paged = true,
    frame = 0,
    closed = false;
  // Resolve the saved block relative to its current spine item after reordering.
  let mark = startMark;
  if (mark.section !== undefined && !Number.isInteger(mark.section))
    mark = beginning;
  if (mark.section !== undefined && mark.local !== undefined) {
    const first = starts[mark.section];
    const next = starts[mark.section + 1] ?? blocks.length;
    if (first === undefined) mark = beginning;
    else if (
      !Number.isInteger(mark.local) ||
      mark.local < 0 ||
      first + mark.local >= next
    )
      mark = { block: first, part: 0, end: 0 };
    else mark = { ...mark, block: first + mark.local };
  }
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
  // A paragraph can span many columns. Resolve the first visible character
  // using DOM ranges, without inserting markers or retaining publisher text.
  function textPoint(el: HTMLElement, character?: number) {
    const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = doc.createRange();
    const box = main.getBoundingClientRect();
    let base = 0;
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const count = (n as Text).length;
      function rectAt(i: number) {
        range.setStart(n!, i);
        range.setEnd(n!, i + 1);
        return range.getBoundingClientRect();
      }
      if (character !== undefined) {
        if (character >= base && character < base + count)
          return { character, rect: rectAt(character - base) };
      } else if (count) {
        let lo = 0,
          hi = count;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          const r = rectAt(mid);
          if (paged ? r.right <= box.left : r.bottom <= box.top) lo = mid + 1;
          else hi = mid;
        }
        if (lo < count) return { character: base + lo, rect: rectAt(lo) };
      }
      base += count;
    }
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
    if (!keepAnchor)
      mark = {
        block: lo,
        part,
        end: 0,
        character: first < start - 1 ? textPoint(el)?.character : undefined,
      };
    else
      chapter = Number(
        blocks[mark.block].closest("article")?.dataset.chapter ?? chapter,
      );
    const section = Number(
      blocks[mark.block].closest("article")?.dataset.chapter,
    );
    remember({ ...mark, section, local: mark.block - starts[section] });
    const pages = Math.max(1, Math.round(length() / span));
    onLocation({
      start: start <= 1,
      end,
      chapter,
      page: Math.round(start / span) + 1,
      pages,
      fraction: Math.min(1, start / Math.max(1, length() - span)),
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
    if (Number.isSafeInteger(mark.character)) {
      const point = textPoint(el, mark.character);
      if (point && point.rect.height) {
        const box = main.getBoundingClientRect();
        const distance = paged
          ? Math.floor((point.rect.left - box.left + offset() + 1) / extent()) *
            extent()
          : point.rect.top - box.top + offset();
        return move(distance, true);
      }
    }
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
    css.backgroundColor =
      p.appearance === "Dark"
        ? "#1d2824"
        : p.appearance === "Sepia"
          ? "#f5e7c7"
          : "#fffdf7";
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
    if (block >= 0) {
      mark = { block, part: 0, end: 0 };
      if (blocks[block] !== el && blocks[block].contains(el)) {
        const before = doc.createRange();
        before.selectNodeContents(blocks[block]);
        before.setEndBefore(el);
        mark.character = before.toString().length;
        resume();
        return;
      }
    }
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
      (e.target as Element | null)?.closest?.(
        "input,select,textarea,[contenteditable=true],[role=slider]",
      )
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
  let touch = 0,
    vertical = 0,
    single = false;
  main.ontouchstart = (e) => {
    single = e.touches.length === 1;
    vertical = e.touches[0].clientY;
    touch = e.touches[0].clientX;
  };
  main.ontouchend = (e) => {
    const dx = e.changedTouches[0].clientX - touch;
    if (
      single &&
      paged &&
      Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - vertical) &&
      Math.abs(dx) > 50 &&
      !window.getSelection()?.toString()
    )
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
    seek(fraction: number) {
      move(fraction * Math.max(0, length() - extent()));
    },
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
