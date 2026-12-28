import { Dialog } from "./dialog";
import { useState, useRef, useEffect, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { matches, commitSearch, type Tool } from "./catalogue";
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
  const results = matches(query);
  function change(q: string) {
    set(q);
    focus(0);
  }
  function open(t: Tool) {
    if (query.trim()) update(commitSearch(history, query));
    dialog.current?.close();
    router.push(t.route + "/");
  }
  useEffect(() => {
    if (dialog.current?.open)
      document
        .getElementById("result-" + index)
        ?.scrollIntoView({ block: "nearest" });
  }, [index, dialog]);
  return (
    <Dialog
      ref={dialog}
      className="modal palette"
      aria-label="Search tools"
      onClose={() => change("")}
    >
      <div className="flex items-center gap-3">
        <Search />
        <input
          ref={input}
          placeholder="Find a tool…"
          aria-label="Find a tool"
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
            ? results.length + " matching tools"
            : "No tools found. Try “cover”, “write” or “Kobo”."
          : "Suggested tools"}
      </p>
      <div role="listbox" aria-label="Tools" id="matches">
        {results.map(({ Icon, title, detail }, i) => (
          <div
            key={title}
            id={"result-" + i}
            role="option"
            aria-selected={index === i}
            onClick={() => open(results[i]!)}
          >
            <Icon />
            <div>
              <strong>{title}</strong>
              <div>{detail}</div>
            </div>
          </div>
        ))}
      </div>
    </Dialog>
  );
}
