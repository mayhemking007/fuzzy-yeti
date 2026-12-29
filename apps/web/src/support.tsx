"use client";
import { useState } from "react";
import { Coffee, Copy, ExternalLink } from "lucide-react";
import { coffeeUrl } from "./coffee";

export function CoffeeLink() {
  return coffeeUrl ? (
    <div>
      <p>
        If the workshop has been useful, you can buy me a coffee. Every
        contribution is appreciated, but never expected.
      </p>
      <a
        className="primary coffee-link"
        href={coffeeUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Coffee /> Buy me a coffee <ExternalLink size={14} aria-hidden="true" />
      </a>
      <p>Entirely optional. The tools are free to use.</p>
    </div>
  ) : (
    <p>
      Contributions are closed for now. You can still help by sharing the
      workshop or sending feedback.
    </p>
  );
}

export function Share() {
  const [notice, setNotice] = useState("");
  return (
    <>
      <button
        className="secondary copy-link"
        onClick={async () => {
          const link = window.location.origin + "/";
          try {
            await navigator.clipboard.writeText(link);
            setNotice("Workshop link copied.");
          } catch {
            setNotice("Copy this link to share the workshop — " + link);
          }
        }}
      >
        <Copy /> Copy workshop link
      </button>
      <span role="status">{notice}</span>
    </>
  );
}
