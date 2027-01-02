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
        We use optional analytics to understand which tools are useful and where
        things could work better.
      </p>
      <p>Your books, files and writing are never included in analytics.</p>
      <p>You can change your preference anytime in Settings.</p>
      <Link href="/privacy/">Privacy Policy</Link>
      <div>
        <button className="secondary" onClick={() => choose(false)}>
          No thanks
        </button>
        <button
          className="secondary"
          onClick={() => {
            choose(true);
            record("page_viewed");
          }}
        >
          Accept
        </button>
      </div>
    </section>
  );
}
