// Session-only counters. No payloads, identifiers, persistence or network transport.
export const eventNames = [
  "tool_entry",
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
