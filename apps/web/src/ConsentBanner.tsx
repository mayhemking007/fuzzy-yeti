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
        <h2 id="analytics-title">Help make Fuzzy Yeti better.</h2>
        <button aria-label="Dismiss for this session" onClick={dismiss}>
          <X size={18} />
        </button>
      </header>
      <p>
        We&apos;d love to know which tools you find useful and where things
        could work better.
      </p>
      <p>
        With your permission, we collect limited usage and performance data.
        Your books, filenames and writing are never included in analytics.
      </p>
      <p>
        You can change your choice anytime in Settings.{" "}
        <Link href="/privacy/">Read our Privacy Policy</Link>.
      </p>
      <div>
        <button className="secondary" onClick={() => choose(false)}>
          Decline
        </button>
        <button
          className="primary"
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
