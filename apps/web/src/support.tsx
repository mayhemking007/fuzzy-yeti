"use client";
import { record } from "./events";
export function Support() {
  const url = process.env.NEXT_PUBLIC_COFFEE_URL;
  return (
    <>
      <h2>Buy Me a Coffee</h2>
      <p>
        Contributions are optional. Every tool is available without payment. Buy
        Me a Coffee handles contributions on its own site.
      </p>
      {url ? (
        <a
          className="primary"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => record("support_click")}
        >
          Buy Me a Coffee ↗
        </a>
      ) : (
        <p>
          Contributions are closed for now. You can still help by sending
          feedback.
        </p>
      )}
    </>
  );
}
