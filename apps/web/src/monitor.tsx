import { useState, useEffect } from "react";
import { configured, consent, record } from "./events";
export function monitor() {
  if (!configured) return;
  try {
    if (localStorage.getItem("fy-metrics") === "yes") {
      consent(true);
      record("return_visit");
    }
  } catch {
    /* No persistent consent. */
  }
  const error = () => record("runtime_error"),
    rejection = () => record("unhandled_rejection");
  window.addEventListener("error", error);
  window.addEventListener("unhandledrejection", rejection);
  return () => {
    window.removeEventListener("error", error);
    window.removeEventListener("unhandledrejection", rejection);
  };
}
export function TelemetrySettings() {
  const [checked, set] = useState(false);
  useEffect(() => {
    try {
      set(localStorage.getItem("fy-metrics") === "yes");
    } catch {
      /* No persistent consent. */
    }
  }, []);
  if (!configured)
    return <p>Event counts stay in this tab. External analytics are off.</p>;
  return (
    <label>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => {
          const on = e.target.checked;
          consent(on);
          set(on);
          try {
            if (on) localStorage.setItem("fy-metrics", "yes");
            else localStorage.removeItem("fy-metrics");
          } catch {
            /* Tab only. */
          }
        }}
      />{" "}
      Share tool usage and coarse error codes with PostHog (US). Includes a
      random page-session ID and repeat visits. No book data or recording.
    </label>
  );
}
