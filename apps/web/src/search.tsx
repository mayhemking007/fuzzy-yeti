import { Dialog } from "./dialog";
import { useState, useRef, useEffect, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { matches, matchingPages, commitSearch } from "./catalogue";
export function ToolSearch({
  dialog,
  history,
  update,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  history: string[];
  update: (next: string[]) => void;
}) {
  const router = useRouter(),
    input = useRef<HTMLInputElement>(null);
  const [query, set] = useState(""),
    [index, focus] = useState(0);
  const groups = [
    { label: "Tools", items: matches(query) },
    { label: "Pages", items: matchingPages(query) },
  ];
  const results = groups.flatMap((group) => group.items);
  function change(q: string) {
    set(q);
    focus(0);
  }
  function open(t: { route: string }) {
    if (query.trim()) update(commitSearch(history, query));
    dialog.current?.close();
    router.push(t.route + "/");
  }
  useEffect(() => {
    if (dialog.current?.open)
      document
        .getElementById("result-" + index)
        ?.scrollIntoView({ block: "nearest" });
  }, [index, dialog, query]);
  return (
    <Dialog
      ref={dialog}
      className="modal palette"
      aria-label="Search tools and pages"
      onClose={() => change("")}
    >
      <div className="flex items-center gap-3">
        <Search />
        <input
          ref={input}
          placeholder="Find a tool or page…"
          aria-label="Find a tool or page"
          className="min-w-0 flex-1"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls="matches"
          aria-activedescendant={results.length ? "result-" + index : undefined}
          value={query}
          maxLength={100}
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !results.length) return;
            if (e.key === "Enter") {
              e.preventDefault();
              open(results[index]!);
            }
            if (["ArrowUp", "ArrowDown"].includes(e.key)) {
              e.preventDefault();
              focus(
                (index + (e.key === "ArrowDown" ? 1 : -1) + results.length) %
                  results.length,
              );
            }
          }}
        />
        <button
          aria-label="Close search"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
      </div>
      {!query && history.length > 0 && (
        <section>
          <div className="flex items-center justify-between">
            <strong>Recent searches</strong>
            <button onClick={() => update([])}>Clear history</button>
          </div>
          {history.map((q) => (
            <span className="chip" key={q}>
              <button
                onClick={() => {
                  change(q);
                  input.current?.focus();
                }}
              >
                {q}
              </button>
              <button
                aria-label={"Remove " + q}
                onClick={() => update(history.filter((v) => v !== q))}
              >
                <X />
              </button>
            </span>
          ))}
        </section>
      )}
      <p role="status">
        {query
          ? results.length
            ? results.length === 1
              ? "1 result"
              : results.length + " results"
            : "No results found. Try “cover”, “write” or “Kobo”."
          : "Search by name or task"}
      </p>
      <div role="listbox" aria-label="Tools and pages" id="matches">
        {groups.map(
          ({ items, label }) =>
            items.length > 0 && (
              <div key={label} role="group" aria-label={label}>
                <div className="eyebrow">{label}</div>
                {items.map((item) => {
                  const { Icon, title, detail } = item;
                  const i = results.indexOf(item);
                  return (
                    <div
                      key={item.id}
                      id={"result-" + i}
                      role="option"
                      aria-selected={index === i}
                      onClick={() => open(item)}
                    >
                      <Icon />
                      <div>
                        <strong>{title}</strong>
                        <div>{detail}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ),
        )}
      </div>
    </Dialog>
  );
}
