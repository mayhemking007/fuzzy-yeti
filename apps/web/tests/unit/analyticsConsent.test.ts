import { afterEach, beforeEach, expect, it, vi } from "vitest";
const items = new Map<string, string>();
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("location", {
    origin: "https://site.invalid",
    pathname: "/private-book.epub/",
  });
  vi.stubEnv("NEXT_PUBLIC_SITE_ORIGIN", "https://site.invalid");
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => items.set(k, v),
    removeItem: (k: string) => items.delete(k),
  });
});
afterEach(() => {
  items.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});
it("expires both decisions without extending consent on activity", async () => {
  const c = await import("../../src/analyticsConsent");
  for (const allowed of [true, false]) {
    c.choose(allowed);
    const limit = 180 * 86400000;
    vi.advanceTimersByTime(limit - 1);
    expect(Boolean(c.measurement())).toBe(allowed);
    expect(c.preference()).toBe(allowed ? "accepted" : "rejected");
    vi.advanceTimersByTime(1);
    expect(c.measurement()).toBeUndefined();
    expect(c.preference()).toBe("ask");
    expect(items.size).toBe(0);
  }
});
it("starts one new session after inactivity, never reports earlier usage or raw paths", async () => {
  const fetch = vi.fn().mockResolvedValue({});
  vi.stubGlobal("fetch", fetch);
  const c = await import("../../src/analyticsConsent");
  const { record, clearEvents } = await import("../../src/events");
  record("conversion_started");
  c.choose(true);
  record("page_viewed");
  const first = c.measurement()!;
  vi.advanceTimersByTime(29 * 60000);
  expect(c.measurement()?.id).toBe(first.id);
  vi.advanceTimersByTime(30 * 60000);
  record("page_viewed");
  const second = c.measurement()!;
  expect(second.id).not.toBe(first.id);
  expect(second.browserId).toBe(first.browserId);
  expect(
    fetch.mock.calls.map(([, options]) => JSON.parse(options.body).event),
  ).toEqual([
    "session_started",
    "page_viewed",
    "session_started",
    "return_visit",
    "page_viewed",
  ]);
  expect(JSON.stringify(fetch.mock.calls)).not.toContain("private-book");
  clearEvents();
  record("page_viewed");
  expect(fetch).toHaveBeenCalledTimes(5);
  expect(items.size).toBe(0);
});
it("fails closed on corrupt or legacy preferences and removes IDs on rejection", async () => {
  const c = await import("../../src/analyticsConsent");
  items.set("fy-metrics", "yes");
  expect(c.measurement()).toBeUndefined();
  c.choose(true);
  const id = c.measurement()!.browserId;
  items.set("fy-analytics", "{");
  expect(c.preference()).toBe("ask");
  expect(items.has("fy-analytics-session")).toBe(false);
  c.choose(true);
  expect(c.measurement()?.browserId).not.toBe(id);
  c.choose(false);
  expect(items.has("fy-analytics-session")).toBe(false);
  expect(items.get("fy-analytics")).not.toContain("browserId");
  expect(c.measurement()).toBeUndefined();
});
it("uses only page memory after explicit permission when storage is blocked", async () => {
  vi.stubGlobal("localStorage", undefined);
  const c = await import("../../src/analyticsConsent");
  expect(c.measurement()).toBeUndefined();
  c.choose(true);
  expect(c.isTemporary()).toBe(true);
  expect(c.measurement()?.browserId).toBeTruthy();
  c.choose(false);
  expect(c.measurement()).toBeUndefined();
});
