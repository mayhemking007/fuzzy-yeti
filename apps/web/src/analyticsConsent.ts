const key = "fy-analytics";
const activityKey = "fy-analytics-session";
const dismissed = "fy-analytics-dismissed";
const lifetime = 180 * 86400000;
const idle = 30 * 60000;
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const configured = Boolean(
  process.env.NEXT_PUBLIC_POSTHOG_KEY && process.env.NEXT_PUBLIC_SITE_ORIGIN,
);
export function available() {
  return (
    configured &&
    typeof location !== "undefined" &&
    location.origin === process.env.NEXT_PUBLIC_SITE_ORIGIN
  );
}
type Choice = {
  version: 1;
  consent: "accepted" | "rejected";
  browserId?: string;
  updatedAt: number;
  expiresAt: number;
};
let temporary: Choice | undefined;
let hidden = false;

const listeners = new Set<() => void>();
export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function notify() {
  listeners.forEach((fn) => fn());
}
function forget() {
  memorySession = undefined;
  try {
    localStorage.removeItem(key);
    localStorage.removeItem(activityKey);
  } catch {
    /* Storage can be blocked. */
  }
}
function read(): Choice | undefined {
  if (!available()) return;
  if (temporary) {
    if (temporary.expiresAt > Date.now()) return temporary;
    temporary = undefined;
  }
  let raw;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return;
  }
  if (raw === null) return;
  try {
    const c = JSON.parse(raw);
    if (
      c.version === 1 &&
      Object.keys(c).length === (c.consent === "accepted" ? 5 : 4) &&
      Number.isSafeInteger(c.updatedAt) &&
      c.updatedAt <= Date.now() &&
      c.expiresAt === c.updatedAt + lifetime &&
      c.expiresAt > Date.now() &&
      ((c.consent === "rejected" && !("browserId" in c)) ||
        (c.consent === "accepted" &&
          typeof c.browserId === "string" &&
          uuid.test(c.browserId)))
    )
      return c;
  } catch {
    /* Invalid preferences require a fresh choice. */
  }
  forget();
}
export function preference() {
  if (!available()) return "off";
  const c = read();
  if (c) return c.consent;
  if (hidden) return "hidden";
  try {
    if (sessionStorage.getItem(dismissed)) return "hidden";
  } catch {
    /* Tab memory only. */
  }
  return "ask";
}
export function dismiss() {
  hidden = true;
  try {
    sessionStorage.setItem(dismissed, "1");
  } catch {
    /* Tab memory only. */
  }
  notify();
}
function clearDismissal() {
  hidden = false;
  try {
    sessionStorage.removeItem(dismissed);
  } catch {
    /* Tab memory only. */
  }
}
export function choose(allow: boolean) {
  if (!available()) return;
  const now = Date.now();
  const choice: Choice = {
    version: 1,
    consent: allow ? "accepted" : "rejected",
    updatedAt: now,
    expiresAt: now + lifetime,
  };
  if (allow) choice.browserId = crypto.randomUUID();
  memorySession = undefined;
  clearDismissal();
  temporary = undefined;
  try {
    localStorage.removeItem(activityKey);
    localStorage.setItem(key, JSON.stringify(choice));
  } catch {
    forget();
    temporary = choice;
  }
  notify();
}
export function isTemporary() {
  return Boolean(temporary);
}
export function resetConsent() {
  temporary = undefined;
  clearDismissal();
  forget();
  notify();
}
export function watchConsent() {
  try {
    localStorage.removeItem("fy-metrics");
  } catch {
    /* Ignore legacy consent. */
  }
  let timer: number;
  function schedule() {
    window.clearTimeout(timer);
    const c = read();
    if (c)
      timer = window.setTimeout(
        () => {
          schedule();
          notify();
        },
        Math.min(86400000, c.expiresAt - Date.now() + 1),
      );
  }
  function sync(e: StorageEvent) {
    if (e.key !== key && e.key !== null) return;
    temporary = undefined;
    clearDismissal();
    notify();
  }
  const stop = subscribe(schedule);
  schedule();
  window.addEventListener("storage", sync);
  return () => {
    stop();
    window.clearTimeout(timer);
    window.removeEventListener("storage", sync);
  };
}
let memorySession: { browserId: string; id: string; last: number } | undefined;
export function measurement() {
  const c = read();
  if (!c?.browserId) return;
  const now = Date.now();
  let previous = temporary ? memorySession : undefined;
  if (!temporary) {
    try {
      previous = JSON.parse(localStorage.getItem(activityKey) || "null");
    } catch {
      previous = undefined;
    }
  }
  const known =
    previous?.browserId === c.browserId &&
    typeof previous.id === "string" &&
    uuid.test(previous.id) &&
    Number.isSafeInteger(previous.last) &&
    previous.last <= now;
  const current =
    known && previous && now - previous.last < idle ? previous : undefined;
  const session = {
    browserId: c.browserId,
    id: current?.id ?? crypto.randomUUID(),
    last: now,
  };
  if (temporary) memorySession = session;
  else
    try {
      localStorage.setItem(activityKey, JSON.stringify(session));
    } catch {
      return;
    }
  return { ...session, fresh: !current, returning: known && !current };
}
