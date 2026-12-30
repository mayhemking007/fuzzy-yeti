import { contact } from "./contact.ts";
import { articles } from "./articles.ts";
import { randomUUID } from "node:crypto";
import express, { type ErrorRequestHandler } from "express";
import type { Logger } from "pino";
import { z } from "zod";

const portSchema = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().min(1).max(65535));
export function readPort(value: string | undefined) {
  const result = portSchema.safeParse(value ?? "4000");
  if (!result.success)
    throw new Error("PORT must be an integer from 1 to 65535");
  return result.data;
}

export function createApp(log: Logger) {
  const app = express();
  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    const requestId = randomUUID();
    const start = performance.now();
    res.locals.requestId = requestId;
    res.setHeader("X-Request-Id", requestId);
    res.on("finish", () =>
      log.info({
        requestId,
        status: res.statusCode,
        durationMs: Math.round(performance.now() - start),
        code: res.locals.code,
        turnstile: res.locals.turnstile,
      }),
    );
    next();
  });
  if (process.env.TRUST_ONE_PROXY === "true") app.set("trust proxy", 1);
  app.use("/api/v1/contact", contact());
  app.use("/api/v1/articles", articles());
  app.get("/health", (_req, res) => {
    res.json({ success: true, data: { status: "ok" } });
  });
  app.use((_req, res) => {
    res.locals.code = "NOT_FOUND";
    res.status(404).json({
      success: false,
      error: { code: res.locals.code, message: "Resource not found." },
      requestId: res.locals.requestId,
    });
  });
  app.use(handleError);
  return app;
}

// Express identifies error middleware by its four parameters.
export const handleError: ErrorRequestHandler = (_error, _req, res, _next) => {
  if (res.headersSent) {
    res.destroy();
    return;
  }
  res.locals.code = "INTERNAL_ERROR";
  res.status(500).json({
    success: false,
    error: { code: res.locals.code, message: "Unexpected server error." },
    requestId: res.locals.requestId,
  });
};
