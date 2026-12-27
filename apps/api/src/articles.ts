import { Worker } from "node:worker_threads";
import express from "express";
import { imageSize } from "image-size";
import { z } from "zod";
import { retrieve, failures, RetrievalError } from "./retrieve.ts";

function parse(
  bytes: Buffer,
  url: string,
  signal: AbortSignal,
  charset?: string,
) {
  const dev = import.meta.url.endsWith(".ts");
  const worker = new Worker(
    new URL(dev ? "./extract.ts" : "./extract.js", import.meta.url),
    {
      execArgv: dev ? ["--experimental-strip-types"] : [],
      workerData: { article: true, bytes, url, charset },
      resourceLimits: {
        maxOldGenerationSizeMb: 128,
        maxYoungGenerationSizeMb: 16,
      },
    },
  );
  return new Promise<unknown>((resolve, reject) => {
    signal.addEventListener(
      "abort",
      () => reject(new RetrievalError("TIMEOUT")),
      { once: true },
    );
    worker.once("message", (m) =>
      m.error ? reject(new RetrievalError(m.error)) : resolve(m.data),
    );
    worker.once("error", () => reject(new RetrievalError("CONTENT_NOT_FOUND")));
    worker.once("exit", () => reject(new RetrievalError("CONTENT_NOT_FOUND")));
  }).finally(() => worker.terminate());
}
function validateImage(bytes: Buffer, type: string) {
  try {
    if (
      type === "image/jpeg"
        ? bytes[0] !== 255 || bytes[1] !== 216
        : bytes.length < 24 || bytes.readUInt32BE(0) !== 0x89504e47
    )
      throw new Error();
    const { width, height, type: format } = imageSize(bytes);
    if (format !== (type === "image/jpeg" ? "jpg" : "png") || !width || !height)
      throw new Error();
    if (width > 8192 || height > 8192 || width * height > 8000000)
      throw new RetrievalError("TOO_LARGE");
  } catch (e) {
    if (e instanceof RetrievalError) throw e;
    throw new RetrievalError("UNSUPPORTED_CONTENT");
  }
}
const body = z.object({ url: z.string().trim().min(1).max(4096) }).strict();
export function articles(fetchPage = retrieve) {
  const router = express.Router();
  const clients = new Map<
    string,
    { until: number; articles: number; images: number }
  >();
  let active = 0;
  const origins = new Set(
    process.env.WEB_ORIGIN
      ? [process.env.WEB_ORIGIN]
      : ["http://127.0.0.1:3000", "http://localhost:3000"],
  );
  router.use((req, res, next) => {
    res
      .set("Cache-Control", "no-store")
      .set("X-Content-Type-Options", "nosniff");
    const origin = req.get("origin");
    if (origin && !origins.has(origin)) {
      res.sendStatus(403);
      return;
    }
    if (origin) res.set("Access-Control-Allow-Origin", origin).vary("Origin");
    if (req.method === "OPTIONS") {
      res
        .set("Access-Control-Allow-Methods", "POST")
        .set("Access-Control-Allow-Headers", "Content-Type")
        .sendStatus(204);
      return;
    }
    next();
  });
  router.use(express.json({ limit: "32kb", inflate: false }));
  router.post(["/extract", "/image"], async (req, res) => {
    const image = req.path === "/image";
    const data = body.safeParse(req.body);
    if (!data.success) throw new RetrievalError("INVALID_URL");
    const now = Date.now(),
      key = req.socket.remoteAddress ?? "unknown";
    for (const [host, c] of clients) if (c.until <= now) clients.delete(host);
    const client = clients.get(key) ?? {
      until: now + 60000,
      articles: 0,
      images: 0,
    };
    if (active >= 4 || (!clients.has(key) && clients.size >= 1000))
      throw new RetrievalError("RATE_LIMITED");
    clients.set(key, client);
    if (image ? ++client.images > 30 : ++client.articles > 10)
      throw new RetrievalError("RATE_LIMITED");
    active++;
    const controller = new AbortController(),
      signal = controller.signal;
    const timer = setTimeout(() => controller.abort(), 15000);
    const cancel = () => controller.abort();
    res.once("close", cancel);
    try {
      const job = async () => {
        const { bytes, type, url, charset } = await fetchPage(
          data.data.url,
          image,
          signal,
        );
        signal.throwIfAborted();
        if (image) {
          validateImage(bytes, type);
          return { type, bytes };
        }
        return { article: await parse(bytes, url, signal, charset) };
      };
      const response = await Promise.race([
        job(),
        new Promise<never>((_, reject) =>
          signal.addEventListener(
            "abort",
            () => reject(new RetrievalError("TIMEOUT")),
            { once: true },
          ),
        ),
      ]);
      if ("article" in response)
        res.json({ success: true, data: response.article });
      else res.type(response.type).send(response.bytes);
    } finally {
      clearTimeout(timer);
      res.off("close", cancel);
      active--;
    }
  });
  const handle: express.ErrorRequestHandler = (err, _req, res, _next) => {
    const code =
      err instanceof RetrievalError
        ? err.code
        : err?.type === "entity.too.large"
          ? "TOO_LARGE"
          : err?.type === "entity.parse.failed"
            ? "INVALID_URL"
            : "UPSTREAM_FAILURE";
    const [status, message] = failures[code];
    res.locals.code = code;
    res.status(status).json({
      success: false,
      error: { code, message },
      requestId: res.locals.requestId,
    });
  };
  router.use(handle);
  return router;
}
