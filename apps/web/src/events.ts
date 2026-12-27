// Session-only counters. No payloads, identifiers, persistence or network transport.
export const eventNames = [
  "tool_entry",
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
  "feedback_opened",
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
export function record(name: EventName) {
  if (eventNames.includes(name)) counts.set(name, (counts.get(name) ?? 0) + 1);
}
export function eventCounts() {
  return Object.fromEntries(counts);
}
export function clearEvents() {
  counts.clear();
}
export function durationSince(start: number) {
  const elapsed = performance.now() - start;
  record(elapsed < 1000 ? "under_1s" : elapsed < 5000 ? "under_5s" : "over_5s");
}
