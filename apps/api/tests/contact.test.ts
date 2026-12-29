import { once } from "node:events";
import { pino } from "pino";
import { it, expect, vi, afterEach, beforeEach } from "vitest";
import { createApp } from "../src/app.ts";
import { categories, hasTool } from "../src/contactFields.ts";
const send = vi.hoisted(() => vi.fn());
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));
const request = fetch;
const verify = vi.fn();
const note = {
  id: crypto.randomUUID(),
  timestamp: new Date().toISOString(),
  category: "bug",
  name: "Private name",
  email: "private@example.org",
  message: "Secret text",
  turnstileToken: "private-token",
};
beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "re_mock")
    .stubEnv("CONTACT_FROM_EMAIL", "from@example.org")
    .stubEnv("CONTACT_TO_EMAIL", "owner@example.org")
    .stubEnv("TURNSTILE_SECRET_KEY", "secret")
    .stubEnv("WEB_ORIGIN", "https://example.org")
    .stubEnv("TRUST_ONE_PROXY", "false")
    .stubEnv("CONTACT_RATE_LIMIT", "3");
  verify.mockImplementation(async () =>
    Response.json({
      success: true,
      action: "contact",
      hostname: "example.org",
    }),
  );
  vi.stubGlobal("fetch", verify);
  send.mockResolvedValue({ data: { id: "accepted" }, error: null });
});
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
async function post(fields: Record<string, unknown> = {}, count = 1) {
  let logs = "";
  const server = createApp(
    pino(
      {},
      {
        write: (line) => {
          logs += line;
        },
      },
    ),
  ).listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const addr = server.address();
    if (!addr || typeof addr === "string") throw Error();
    const responses = [];
    for (let i = 0; i < count; i++) {
      const response = await request(
        "http://127.0.0.1:" + addr.port + "/api/v1/contact",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-forwarded-for": "198.51.100." + i,
          },
          body: JSON.stringify({ ...note, ...fields }),
        },
      );
      const body = await response.json();
      expect(logs + JSON.stringify(body)).not.toMatch(
        /Private name|example.org|Secret text|private-token|re_mock|provider detail/,
      );
      responses.push({ status: response.status, code: body.error?.code });
    }
    return responses.at(-1)!;
  } finally {
    server.close();
  }
}
it.each(categories)("accepts %s by email", async (category) => {
  const tool = hasTool(category) ? "epub-reader" : undefined;
  expect((await post({ category, tool })).status).toBe(201);
  expect(send).toHaveBeenCalledTimes(1);
  const [mail, options] = send.mock.calls[0]!;
  expect(mail).toMatchObject({
    to: "owner@example.org",
    from: "from@example.org",
    replyTo: note.email,
    subject:
      "[Fuzzy Yeti · " +
      category[0]!.toUpperCase() +
      category.slice(1) +
      "]" +
      (tool ? " EPUB Reader" : ""),
  });
  for (const value of [note.timestamp, note.name, note.email, note.message])
    expect(mail.text).toContain(value);
  expect(options.idempotencyKey).toBe("contact/" + note.id);
});
it.each([
  { category: "unknown" },
  { category: "partnership", email: undefined },
  { email: "bad" },
  { message: "  " },
  { message: "x".repeat(5001) },
  { name: "a\nb" },
  { website: "bot" },
  { tool: "constructor" },
  { tool: "invalid" },
  { category: "hello", tool: "epub-reader" },
  { to: "other@example.org" },
  { turnstileToken: "" },
])("rejects invalid contact %#", async (fields) => {
  expect((await post(fields)).status).toBe(400);
  expect(verify).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
});
it("limits attempts despite forwarded headers", async () => {
  expect((await post({ email: undefined }, 4)).code).toBe(
    "CONTACT_RATE_LIMITED",
  );
  expect(send).toHaveBeenCalledTimes(3);
  expect(send.mock.calls[0]![0].replyTo).toBeUndefined();
});
it("rejects replayed, expired or wrong origin challenges", async () => {
  for (const answer of [
    { success: false },
    { success: true, hostname: "wrong", action: "contact" },
    { success: true, hostname: "example.org", action: "wrong" },
  ]) {
    verify.mockResolvedValueOnce(Response.json(answer));
    expect((await post()).code).toBe("CONTACT_VERIFICATION_FAILED");
  }
  expect(send).not.toHaveBeenCalled();
});
it.each([
  ["daily_quota_exceeded", "DAILY_QUOTA_EXCEEDED"],
  ["monthly_quota_exceeded", "MONTHLY_QUOTA_EXCEEDED"],
  ["rate_limit_exceeded", "RATE_LIMITED"],
  ["service_unavailable", "TEMPORARILY_UNAVAILABLE"],
  ["invalid_api_key", "DELIVERY_FAILED"],
])("sanitizes %s", async (name, code) => {
  send.mockResolvedValue({ error: { name, message: "provider detail" } });
  expect((await post()).code).toBe("CONTACT_" + code);
});
it("fails closed for verification outages, provider timeouts and missing config", async () => {
  verify.mockRejectedValueOnce(Error("provider detail"));
  expect((await post()).status).toBe(503);
  send.mockRejectedValueOnce(
    new DOMException("provider detail", "TimeoutError"),
  );
  expect((await post()).status).toBe(503);
  vi.stubEnv("RESEND_API_KEY", "");
  expect((await post()).status).toBe(503);
  expect(send).toHaveBeenCalledTimes(1);
});

it("rejects oversized bodies and production test credentials before verification", async () => {
  expect((await post({ message: "a".repeat(33000) })).status).toBe(413);
  vi.stubEnv("NODE_ENV", "production").stubEnv(
    "TURNSTILE_SECRET_KEY",
    "1x0000000000000000000000000000000AA",
  );
  expect((await post()).status).toBe(503);
  expect(verify).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
});
