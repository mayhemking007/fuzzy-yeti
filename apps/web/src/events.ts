import { measurement, resetConsent, subscribe } from "./analyticsConsent";
import { tools } from "./catalogue";
import { pages } from "./pages";
function safePage() {
  const slug = location.pathname.replace(/\/$/, "").slice(1);
  return !slug
    ? "home"
    : slug === "tools" || Object.hasOwn(pages, slug)
      ? slug
      : undefined;
}

export const eventNames = [
  "page_viewed",
  "session_started",
  "tool_entry",
  "support_click",
  "runtime_error",
  "unhandled_rejection",
  "edit_download",
  "return_visit",
  "preview_started",
  "creator_opened",
  "article_started",
  "article_succeeded",
  "article_failed",
  "article_access_error",
  "article_timeout",
  "article_size_limit",
  "article_rate_limit",
  "article_unreadable",
  "article_invalid_url",
  "article_upstream_error",
  "local_generation",
  "server_retrieval",
  "under_1s",
  "under_5s",
  "over_5s",
  "manual_paste",
  "fallback_paste",
  "generation_started",
  "generation_completed",
  "generation_failed",
  "epub_download",
  "image_requested",
  "conversion_started",
  "conversion_completed",
  "conversion_failed",
  "conversion_cancelled",
  "conversion_download",
  "editor_opened",
  "export_started",
  "export_ready",
  "export_failed",
  "local_selection_started",
  "local_selection_succeeded",
  "local_selection_failed",
  "sample_selected",
  "contact_form_opened",
  "contact_submitted",
  "contact_failed",
  "contact_email_clicked",
  "contact_fallback_clicked",
  "contact_message_copied",
  "reader_started",
  "reader_opened",
  "reader_failed",
  "preview_opened",
  "preview_device_changed",
  "preview_orientation_changed",
  "preview_grayscale_toggled",
  "preview_cover_opened",
  "preview_failed",
] as const;
type EventName = (typeof eventNames)[number];
const counts = new Map<EventName, number>();
const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

const starts = new Map<string, number>();
subscribe(() => starts.clear());
export function record(name: EventName, format?: string) {
  if (
    !eventNames.includes(name) ||
    name === "return_visit" ||
    name === "session_started"
  )
    return;
  counts.set(name, (counts.get(name) ?? 0) + 1);
  try {
    const session = measurement();
    if (!session) return;
    const tool = tools.find(
      (t) => "/" + t.id === location.pathname.replace(/\/$/, ""),
    )?.id;
    const operation = name.split("_")[0]!;
    if (name.endsWith("_started")) starts.set(operation, performance.now());
    const start = starts.get(operation);
    const elapsed = start === undefined ? undefined : performance.now() - start;
    const failed =
      name.endsWith("_failed") ||
      name.endsWith("_error") ||
      name === "unhandled_rejection";
    const terminal =
      failed || /_(completed|opened|ready|succeeded|cancelled)$/.test(name);
    if (terminal) starts.delete(operation);
    const exception =
      name === "runtime_error" || name === "unhandled_rejection";
    const properties = {
      analytics_session: session.id,
      page: name === "page_viewed" ? (tool ?? safePage()) : undefined,
      tool,
      format: format === "EPUB" || format === "KEPUB" ? format : undefined,
      processing: /^(article_|image_requested|server_retrieval)/.test(name)
        ? "server"
        : /^(conversion_|reader_|preview_|generation_|export_|local_|manual_|fallback_|edit_|epub_)/.test(
              name,
            )
          ? "browser"
          : undefined,
      duration:
        terminal && elapsed !== undefined
          ? elapsed < 1000
            ? "under_1s"
            : elapsed < 5000
              ? "under_5s"
              : "over_5s"
          : undefined,
      error_code: failed ? name : undefined,
      $process_person_profile: false,
      $geoip_disable: true,
      $exception_list: exception
        ? [
            {
              type: name,
              value: "Workshop error",
              mechanism: { handled: false, type: "generic" },
            },
          ]
        : undefined,
    };
    const send = (event: string, data: object) => {
      void fetch("https://us.i.posthog.com/i/v0/e/", {
        method: "POST",
        referrerPolicy: "no-referrer",
        credentials: "omit",
        redirect: "error",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: key,
          distinct_id: session.browserId,
          event,
          properties: data,
        }),
      }).catch(() => {});
    };
    if (session.fresh) {
      const props = {
        analytics_session: session.id,
        $process_person_profile: false,
        $geoip_disable: true,
      };
      send("session_started", props);
      if (session.returning) send("return_visit", props);
    }
    send(exception ? "$exception" : name, properties);
  } catch {
    /* Telemetry is optional. */
  }
}
export function eventCounts() {
  return Object.fromEntries(counts);
}
export function clearEvents() {
  counts.clear();
  starts.clear();
  resetConsent();
}
export function durationSince(start: number) {
  const elapsed = performance.now() - start;
  record(elapsed < 1000 ? "under_1s" : elapsed < 5000 ? "under_5s" : "over_5s");
}
