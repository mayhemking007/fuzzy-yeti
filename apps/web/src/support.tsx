"use client";
import { useState } from "react";
import { Coffee, Copy, ExternalLink } from "lucide-react";
import { coffeeUrl } from "./coffee";

const websiteUrl = new URL(
  "/",
  process.env.NEXT_PUBLIC_SITE_ORIGIN || "https://fuzzyyeti.site",
).href;

export function CoffeeLink() {
  return coffeeUrl ? (
    <div>
      <a
        className="primary coffee-link"
        href={coffeeUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Coffee /> Buy me a coffee <ExternalLink size={14} aria-hidden="true" />
      </a>
      <p>Entirely optional. The tools are here for everyone.</p>
    </div>
  ) : (
    <p>Contributions are unavailable right now.</p>
  );
}

export function Share() {
  const [notice, setNotice] = useState("");
  return (
    <>
      <button
        className="secondary copy-link"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(websiteUrl);
            setNotice("Website link copied.");
          } catch {
            setNotice("Copy this link to share Fuzzy Yeti: " + websiteUrl);
          }
        }}
      >
        <Copy /> Copy website link
      </button>
      <span role="status">{notice}</span>
    </>
  );
}
