import express, { type ErrorRequestHandler } from "express";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { browserAccess } from "./access.ts";

export const db = new PrismaClient({ log: [] });
export function expireFeedback(now = Date.now()) {
  return db.feedback.deleteMany({
    where: { createdAt: { lt: new Date(now - 90 * 86400000) } },
  });
}
const common = {
  id: z.uuidv4(),

  message: z
    .string()
    .trim()
    .min(1)
    .max(5000)
    .regex(/^[^\u0000]+$/u),
  email: z.email().max(254).optional(),
};
const input = z.union([
  z.strictObject({
    ...common,
    category: z.literal("contact"),
    name: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .regex(/^[^\r\n\u0000]+$/u)
      .optional(),
    subject: z
      .string()
      .trim()
      .min(1)
      .max(150)
      .regex(/^[^\r\n\u0000]+$/u)
      .optional(),
  }),
  z.strictObject({
    ...common,
    category: z.enum(["bug", "feature", "usability", "general"]),
    tool: z
      .enum([
        "epub-reader",
        "kepub-reader",
        "ebook-preview",
        "edit-epub-metadata",
        "change-epub-cover",
        "manage-epub-chapters",
        "article-to-epub",
        "text-to-epub",
        "epub-to-kepub",
      ])
      .optional(),
  }),
]);
export function feedback() {
  const router = express.Router();
  browserAccess(router);
  const clients = new Map<string, { until: number; count: number }>();
  function reject(res: express.Response, status: number, code: string) {
    res.locals.code = code;
    res.status(status).json({
      success: false,
      error: { code, message: "Unable to accept feedback." },
      requestId: res.locals.requestId,
    });
  }
  router.post(
    "/",
    (req, res, next) => {
      const now = Date.now(),
        key = req.ip ?? "unknown";
      for (const [ip, c] of clients) if (c.until <= now) clients.delete(ip);
      const client = clients.get(key) ?? { until: now + 60000, count: 0 };
      if ((clients.size >= 1000 && !clients.has(key)) || ++client.count > 5) {
        res.set("Retry-After", "60");
        return reject(res, 429, "RATE_LIMITED");
      }
      clients.set(key, client);
      next();
    },
    express.json({ limit: "32kb", inflate: false }),
    async (req, res) => {
      const parsed = input.safeParse(req.body);
      if (!parsed.success) return reject(res, 400, "INVALID_FEEDBACK");
      try {
        const result = await db.feedback.createMany({
          data: [parsed.data],
          skipDuplicates: true,
        });
        if (!result.count) return reject(res, 409, "DUPLICATE");
        res.status(201).json({ success: true, data: { received: true } });
      } catch {
        return reject(res, 503, "UNAVAILABLE");
      }
    },
  );
  const invalid: ErrorRequestHandler = (err, _req, res, _next) =>
    reject(res, err.status === 413 ? 413 : 400, "INVALID_FEEDBACK");
  router.use(invalid);
  return router;
}
