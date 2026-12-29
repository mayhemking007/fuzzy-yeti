"use client";
import { useState } from "react";
import { Coffee, Copy } from "lucide-react";
import { record } from "./events";

export function CoffeeLink() {
  const url = process.env.NEXT_PUBLIC_COFFEE_URL;
  return url ? (
    <div>
      <p>
        Contributions are optional. Buy Me a Coffee handles them on its own
        site.
      </p>
      <a
        className="primary"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => record("support_click")}
      >
        <Coffee /> Buy me a coffee ↗
      </a>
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
        className="secondary"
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
