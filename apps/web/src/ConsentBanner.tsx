import Link from "next/link";
import { useEffect } from "react";
import { X } from "lucide-react";
import { choose, dismiss } from "./analyticsConsent";
import { record } from "./events";
import { useChoice } from "./monitor";
import { YetiMascot } from "./brand";

export function ConsentBanner() {
  const show = useChoice() === "ask";
  useEffect(() => {
    if (!show) return;
    function escape(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !document.querySelector(
          "dialog[open],.writing-desk,.reader,.preview,.editor,.converter,:fullscreen",
        )
      )
        dismiss();
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [show]);
  if (!show) return null;
  return (
    <section className="analytics-banner" aria-labelledby="analytics-title">
      <header>
        <YetiMascot size={48} variant="friendly" />
        <h2 id="analytics-title">Help improve Fuzzy Yeti</h2>
        <button aria-label="Dismiss for this session" onClick={dismiss}>
          <X size={18} />
        </button>
      </header>
      <p>
        May we send tool usage and error categories to PostHog (US)? A random ID
        recognizes this browser for up to 180 days. Books and writing stay
        private.
      </p>
      <p>
        Change anytime in Settings. <Link href="/privacy/">Privacy Policy</Link>
      </p>
      <div>
        <button className="secondary" onClick={() => choose(false)}>
          No thanks
        </button>
        <button
          className="primary"
          onClick={() => {
            choose(true);
            record("page_viewed");
          }}
        >
          Allow analytics
        </button>
      </div>
    </section>
  );
}
