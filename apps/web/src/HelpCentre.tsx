"use client";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import {
  BookOpen,
  PenLine,
  ArrowLeftRight,
  LockKeyhole,
  ChevronDown,
  Search,
} from "lucide-react";
import { YetiMascot } from "./brand";
import { categories, questions, type Category } from "./helpContent";
import { tools } from "./catalogue";
import { labels } from "./navigation";
const icons = {
  reading: BookOpen,
  editing: PenLine,
  converting: ArrowLeftRight,
  privacy: LockKeyhole,
};
export function HelpCentre() {
  const input = useRef<HTMLInputElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [query, setQuery] = useState(""),
    [selected, select] = useState<Category>();
  const terms = query.toLowerCase().trim().split(/\s+/);
  const matches = questions.filter((item) => {
    if (selected && selected !== item.category) return false;
    const text = [
      categories[item.category],
      item.question,
      item.answer,
      item.keywords,
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  return (
    <article className="editorial help-page">
      <header className="yeti-intro">
        <div>
          <h1>How can we help?</h1>
          <p className="intro">Find answers about Fuzzy Yeti and its tools.</p>
        </div>
        <YetiMascot variant="curious" size={112} />
      </header>
      <div className="help-search">
        <Search aria-hidden="true" />
        <input
          type="search"
          ref={input}
          disabled={!ready}
          aria-label="Search help"
          placeholder="Search help articles and questions..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {(query || selected) && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              select(undefined);
              input.current?.focus();
            }}
          >
            Clear
          </button>
        )}
      </div>
      <div className="help-topics">
        {(Object.keys(categories) as Category[]).map((id) => {
          const Icon = icons[id];
          return (
            <button
              key={id}
              disabled={!ready}
              type="button"
              aria-pressed={selected === id}
              onClick={() => select(selected === id ? undefined : id)}
            >
              <Icon aria-hidden="true" />
              {categories[id]}
            </button>
          );
        })}
      </div>
      <h2>Frequently asked questions</h2>
      <p role="status">
        {!matches.length
          ? "No questions found. Try a shorter search or clear the filters."
          : selected || query
            ? matches.length +
              " " +
              (matches.length === 1 ? "result" : "results")
            : ""}
      </p>
      {matches.map((item) => (
        <details key={item.id}>
          <summary>
            {item.question}
            <ChevronDown aria-hidden="true" />
          </summary>
          <p>
            {item.answer}
            {item.related && (
              <>
                {" "}
                <Link
                  prefetch={false}
                  href={
                    item.related === "feedback"
                      ? "/contact/?reason=feedback"
                      : "/" + item.related
                  }
                >
                  {tools.find((t) => t.id === item.related)?.title ??
                    labels[item.related]}
                </Link>
              </>
            )}
          </p>
        </details>
      ))}
      <section className="help-end">
        <h2>Still need a hand?</h2>
        <p>Couldn’t find what you were looking for?</p>
        <div className="journal-actions">
          <Link href="/contact" prefetch={false}>
            Contact
          </Link>
          <Link href="/contact/?reason=feedback" prefetch={false}>
            Send feedback
          </Link>
        </div>
      </section>
    </article>
  );
}
