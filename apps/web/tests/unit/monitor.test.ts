import { expect, it, vi, afterEach } from "vitest";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});
it("sends only opted-in allowlisted diagnostics on the configured origin", async () => {
  const fetch = vi.fn().mockResolvedValue({});
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("location", {
    origin: "https://site.invalid",
    pathname: "/epub-reader/",
    search: "?title=private",
  });
  vi.stubEnv("NEXT_PUBLIC_SITE_ORIGIN", "https://site.invalid");
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
  const { consent, record, clearEvents } = await import("../../src/events");
  record("tool_entry");
  expect(fetch).not.toHaveBeenCalled();
  consent(true);
  record("private" as never);
  record("reader_started", "private.epub");
  record("reader_failed");
  record("runtime_error");
  clearEvents();
  record("manual_paste");
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(JSON.stringify(fetch.mock.calls)).not.toContain("private");
  expect(fetch.mock.calls[0]![1]).toMatchObject({
    referrerPolicy: "no-referrer",
    credentials: "omit",
  });
  expect(JSON.parse(fetch.mock.calls[1]![1].body).properties).toMatchObject({
    tool: "epub-reader",
    processing: "browser",
    error_code: "reader_failed",
    duration: "under_1s",
  });
  expect(JSON.parse(fetch.mock.calls[2]![1].body).event).toBe("$exception");
  vi.stubGlobal("location", { origin: "http://localhost" });
  consent(true);
  record("manual_paste");
  expect(fetch).toHaveBeenCalledTimes(3);
});
