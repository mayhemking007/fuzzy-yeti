import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { groups, tools, type Tool } from "./catalogue";
function Card({ tool, group }: { tool: Tool; group?: string }) {
  const { Icon } = tool;
  return (
    <Link
      prefetch={false}
      className="tool-card"
      href={group ? "/tools/?group=" + group : tool.route}
    >
      <Icon />
      <div>
        <strong>
          {group === "Read"
            ? "Read a Book"
            : group === "Edit"
              ? "Edit Your Book"
              : tool.title}
        </strong>
        <p>
          {group === "Read"
            ? "Read an ebook with your preferred fonts and layout."
            : group === "Edit"
              ? "Update book details, change covers or organize chapters."
              : tool.detail}
        </p>
        {!group && tool.group === "Create" && tool.id === "article-to-epub" && (
          <small>{tool.processing}</small>
        )}
      </div>
      <ArrowUpRight />
    </Link>
  );
}
export function Catalogue({
  all = false,
  selected = false,
}: {
  all?: boolean;
  selected?: boolean;
}) {
  const [filter, choose] = useState("All Tools");
  useEffect(() => {
    if (all) {
      const group = new URLSearchParams(location.search).get("group");
      choose(groups.find((g) => g === group) ?? "All Tools");
    }
  }, [all]);
  if (!all)
    return (
      <section className="catalogue">
        <div className="sectionhead">
          <h2>{selected ? "Create a book" : "Explore tools"}</h2>
          <Link prefetch={false} href="/tools">
            View All Tools <ArrowRight />
          </Link>
        </div>
        <div className={selected ? "tool-grid pair" : "tool-grid"}>
          {tools
            .filter((t) =>
              selected
                ? t.group === "Create"
                : ![
                    "kepub-reader",
                    "change-epub-cover",
                    "manage-epub-chapters",
                  ].includes(t.id),
            )
            .map((tool) => (
              <Card
                key={tool.id}
                tool={tool}
                group={
                  tool.group === "Edit" || tool.id === "epub-reader"
                    ? tool.group
                    : undefined
                }
              />
            ))}
        </div>
      </section>
    );
  return (
    <>
      <div className="filters" role="group" aria-label="Tool categories">
        {["All Tools", ...groups].map((g) => (
          <button key={g} aria-pressed={filter === g} onClick={() => choose(g)}>
            {g}
          </button>
        ))}
      </div>
      {groups
        .filter((g) => filter === "All Tools" || filter === g)
        .map((g) => (
          <section key={g} className="category-grid">
            <h2>{g}</h2>
            <div className="tool-grid">
              {tools
                .filter((t) => t.group === g)
                .map((tool) => (
                  <Card key={tool.id} tool={tool} />
                ))}
            </div>
          </section>
        ))}
    </>
  );
}
