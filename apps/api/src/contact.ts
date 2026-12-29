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
      if (
        !settings.success ||
        (process.env.NODE_ENV === "production" &&
          /^[123]x0{8}/.test(settings.data.TURNSTILE_SECRET_KEY))
      )
        return reject(res, 503, "TEMPORARILY_UNAVAILABLE");
      const {
        RESEND_API_KEY,
        CONTACT_FROM_EMAIL,
        CONTACT_TO_EMAIL,
        TURNSTILE_SECRET_KEY,
      } = settings.data;
      const note = parsed.data;
      try {
        const check = await fetch(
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
        if (!check.ok) return reject(res, 503, "TEMPORARILY_UNAVAILABLE");
        const verification = await check.json();
        if (
          verification.success !== true ||
          verification.action !== "contact" ||
          (process.env.WEB_ORIGIN &&
            verification.hostname !== new URL(process.env.WEB_ORIGIN).hostname)
        )
          return reject(res, 400, "VERIFICATION_FAILED");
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
