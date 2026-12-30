import { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  available,
  choose,
  isTemporary,
  preference,
  subscribe,
  watchConsent,
} from "./analyticsConsent";
import { record } from "./events";
export function monitor() {
  if (!available()) return;
  const stop = watchConsent();
  const error = () => record("runtime_error"),
    rejection = () => record("unhandled_rejection");
  window.addEventListener("error", error);
  window.addEventListener("unhandledrejection", rejection);
  return () => {
    stop();
    window.removeEventListener("error", error);
    window.removeEventListener("unhandledrejection", rejection);
  };
}
export function useChoice() {
  return useSyncExternalStore(subscribe, preference, () => "off" as const);
}
export function TelemetrySettings() {
  const state = useChoice();
  if (state === "off")
    return <p>Event counts stay in this tab. External analytics are off.</p>;
  return (
    <div className="analytics-setting">
      <label>
        <input
          type="checkbox"
          checked={state === "accepted"}
          onChange={(e) => choose(e.target.checked)}
        />{" "}
        Product analytics
      </label>
      <p>
        Share tool usage, performance and error categories with PostHog (US). A
        random browser ID recognizes return visits for up to 180 days. Turning
        this off removes the ID and stops future reports. No books, writing,
        filenames or contact messages are included.{" "}
        <Link href="/privacy/">Privacy Policy</Link>
      </p>
      {isTemporary() && (
        <p role="status">
          Storage is unavailable. This choice applies to this page only.
        </p>
      )}
    </div>
  );
}
