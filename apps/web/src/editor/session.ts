import type { Book } from "@fuzzy-yeti/epub-core";
import type { Draft } from "@fuzzy-yeti/epub-core/edit";
export type Session = {
  source: Book;
  initial: Draft;
  movable: boolean;
  current: Draft;
  history: Draft[];
  saved: Draft;
};
export function change(session: Session, patch: Partial<Draft>, merge = false) {
  const history = merge
    ? [...session.history]
    : [...session.history, session.current].slice(-50);
  // Retain a bounded amount of replacement image data across undo steps.
  const images = new Set<Blob>();
  let size = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    const image = history[i].cover;
    if (image && !images.has(image)) {
      images.add(image);
      size += image.size;
    }
    if (size > 32 * 1024 * 1024) {
      history.splice(0, i + 1);
      break;
    }
  }
  return { ...session, current: { ...session.current, ...patch }, history };
}
export function undo(s: Session) {
  const current = s.history.at(-1);
  return current ? { ...s, current, history: s.history.slice(0, -1) } : s;
}
