import express, { type ErrorRequestHandler } from "express";
import { Resend } from "resend";
import { z } from "zod";
import { browserAccess } from "./access.ts";
import { categories, hasTool, toolNames, formatNote } from "./contactFields.ts";

const email = z.email().max(254);
const input = z
  .strictObject({
    id: z.uuidv4(),
    timestamp: z.iso.datetime(),
    category: z.enum(categories),
    name: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .regex(/^[^\r\n\u0000]+$/)
      .optional(),
    email: email.optional(),
    tool: z
      .string()
      .refine((v) => Object.hasOwn(toolNames, v))
      .optional(),
    message: z
      .string()
      .trim()
      .min(1)
      .max(5000)
      .regex(/^[^\u0000]+$/),
    website: z.literal("").optional(),
    turnstileToken: z.string().trim().min(1).max(2048),
  })
  .refine(
    (v) =>
      (v.category !== "partnership" || !!v.email) &&
      (!v.tool || hasTool(v.category)),
  );
const config = z.object({
  RESEND_API_KEY: z.string().regex(/^re_\S+$/),
  CONTACT_FROM_EMAIL: email,
  CONTACT_TO_EMAIL: email,
  TURNSTILE_SECRET_KEY: z.string().trim().min(1),
});
// Cloudflare's public always-pass fixture has a fixed host and no action.
const testSecret = "1x0000000000000000000000000000000AA";
const testToken = "XXXX.DUMMY.TOKEN.XXXX";
const resultSchema = z.object({
  success: z.boolean(),
  hostname: z.string().optional(),
  action: z.string().optional(),
  "error-codes": z.array(z.string()).default([]),
});
const knownErrors = new Set([
  "missing-input-secret",
  "invalid-input-secret",
  "missing-input-response",
  "invalid-input-response",
  "bad-request",
  "timeout-or-duplicate",
  "internal-error",
]);
function reject(res: express.Response, status: number, reason: string) {
  res.locals.code = "CONTACT_" + reason;
  res.status(status).json({
    success: false,
    error: {
      code: res.locals.code,
      message: "Unable to confirm submission.",
    },
    requestId: res.locals.requestId,
  });
}
export function contact() {
  const router = express.Router();
  browserAccess(router);
  const limit =
    z.coerce.number().int().positive().safeParse(process.env.CONTACT_RATE_LIMIT)
      .data ?? 3;
  const clients = new Map<string, { until: number; count: number }>();
  router.post(
    "/",
    (req, res, next) => {
      const now = Date.now(),
        key = req.ip ?? "unknown";
      for (const [ip, c] of clients) if (c.until <= now) clients.delete(ip);
      const client = clients.get(key) ?? { until: now + 900000, count: 0 };
      if (
        (clients.size >= 1000 && !clients.has(key)) ||
        ++client.count > limit
      ) {
        res.set("Retry-After", String(Math.ceil((client.until - now) / 1000)));
        return reject(res, 429, "RATE_LIMITED");
      }
      clients.set(key, client);
      next();
    },
    express.json({ limit: "32kb", inflate: false }),
    async (req, res) => {
      const parsed = input.safeParse(req.body);
      if (!parsed.success) return reject(res, 400, "VALIDATION_FAILED");
      const settings = config.safeParse(process.env);
      if (!settings.success) return reject(res, 503, "TEMPORARILY_UNAVAILABLE");
      const {
        RESEND_API_KEY,
        CONTACT_FROM_EMAIL,
        CONTACT_TO_EMAIL,
        TURNSTILE_SECRET_KEY,
      } = settings.data;
      const note = parsed.data;
      const testMode =
        process.env.NODE_ENV === "development" ||
        process.env.NODE_ENV === "test";
      const testing = /^[123]x0{8}/.test(TURNSTILE_SECRET_KEY);
      function unavailable(reason: string) {
        res.locals.turnstile = reason;
        return reject(res, 503, "TEMPORARILY_UNAVAILABLE");
      }
      function invalidToken(reason: string) {
        res.locals.turnstile = reason;
        return reject(res, 400, "VERIFICATION_FAILED");
      }
      if (testing && !testMode) return unavailable("test_credentials_disabled");
      const origin = process.env.WEB_ORIGIN;
      const host =
        origin && URL.canParse(origin) ? new URL(origin).hostname : undefined;
      if (!host && (origin || process.env.NODE_ENV === "production"))
        return unavailable("invalid_configuration");
      let check: Response;
      try {
        check = await fetch(
          "https://challenges.cloudflare.com/turnstile/v0/siteverify",
          {
            method: "POST",
            redirect: "error",
            signal: AbortSignal.timeout(5000),
            body: new URLSearchParams({
              secret: TURNSTILE_SECRET_KEY,
              response: note.turnstileToken,
            }),
          },
        );
      } catch {
        return unavailable("network_failure");
      }
      if (!check.ok) return unavailable("provider_http_error");
      const result = resultSchema.safeParse(
        await check.json().catch(() => null),
      );
      if (!result.success) return unavailable("invalid_provider_response");
      const verification = result.data;
      const errors = verification["error-codes"];
      if (!verification.success || errors.length) {
        const code = errors.find((value) => knownErrors.has(value));
        return invalidToken(
          code ? "provider_rejection:" + code : "provider_rejection",
        );
      }
      if (testing) {
        if (
          TURNSTILE_SECRET_KEY !== testSecret ||
          note.turnstileToken !== testToken
        )
          return invalidToken("test_credential_mismatch");
        if (verification.hostname !== "example.com")
          return invalidToken("hostname_mismatch");
        if (verification.action !== undefined)
          return invalidToken("action_mismatch");
      } else {
        if (note.turnstileToken === testToken)
          return invalidToken("dummy_token_disabled");
        if (verification.action !== "contact")
          return invalidToken("action_mismatch");
        if (host && verification.hostname !== host)
          return invalidToken("hostname_mismatch");
      }
      try {
        const { data, error } = await new Resend(RESEND_API_KEY).emails.send(
          {
            from: CONTACT_FROM_EMAIL,
            to: CONTACT_TO_EMAIL,
            replyTo: note.email,
            ...formatNote(note),
          },
          {
            idempotencyKey: "contact/" + note.id,
            signal: AbortSignal.timeout(8000),
          },
        );
        if (error) {
          switch (error.name) {
            case "daily_quota_exceeded":
              return reject(res, 429, "DAILY_QUOTA_EXCEEDED");
            case "monthly_quota_exceeded":
              return reject(res, 429, "MONTHLY_QUOTA_EXCEEDED");
            case "rate_limit_exceeded":
              return reject(res, 429, "RATE_LIMITED");
            case "service_unavailable":
            case "application_error":
            case "internal_server_error":
            case "concurrent_idempotent_requests":
              return reject(res, 503, "TEMPORARILY_UNAVAILABLE");
            default:
              return reject(res, 502, "DELIVERY_FAILED");
          }
        }
        if (!data?.id) return reject(res, 502, "DELIVERY_FAILED");
        res.status(201).json({ success: true, data: { received: true } });
      } catch {
        return reject(res, 503, "TEMPORARILY_UNAVAILABLE");
      }
    },
  );
  const invalid: ErrorRequestHandler = (err, _req, res, _next) =>
    reject(res, err.status === 413 ? 413 : 400, "VALIDATION_FAILED");
  router.use(invalid);
  return router;
}
