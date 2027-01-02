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
          role="switch"
          aria-describedby="usage-analytics-description"
          checked={state === "accepted"}
          onChange={(e) => choose(e.target.checked)}
        />{" "}
        Usage analytics
      </label>
      <p id="usage-analytics-description">
        Help improve Fuzzy Yeti by sharing limited usage and performance data.
        Your books, filenames and writing are never included.
      </p>
      <Link href="/privacy/">Learn more in our Privacy Policy</Link>.
      {isTemporary() && (
        <p role="status">
          Storage is unavailable. This choice applies to this page only.
        </p>
      )}
    </div>
  );
}
