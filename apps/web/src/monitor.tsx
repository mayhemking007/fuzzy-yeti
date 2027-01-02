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
      <div className="analytics-setting-row">
        <div>
          <strong id="usage-analytics-label">Usage analytics</strong>
          <p id="usage-analytics-description">
            Help improve Fuzzy Yeti by sharing information about tool usage,
            performance and errors. Your books, writing and personal messages
            are not included.
          </p>
          <Link href="/privacy/">Learn more in our Privacy Policy</Link>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={state === "accepted"}
          aria-labelledby="usage-analytics-label"
          aria-describedby="usage-analytics-description"
          onClick={() => choose(state !== "accepted")}
        >
          <span aria-hidden="true">{state === "accepted" ? "On" : "Off"}</span>
        </button>
      </div>
      {isTemporary() && (
        <p role="status">
          Storage is unavailable. This choice applies to this page only.
        </p>
      )}
    </div>
  );
}
