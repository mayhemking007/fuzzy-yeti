import { expireFeedback } from "./feedback.ts";
import { pino } from "pino";
import { createApp, readPort } from "./app.ts";

const port = readPort(process.env.PORT);
const log = pino({ base: undefined });
if (
  process.env.NODE_ENV === "production" &&
  (!process.env.DATABASE_URL ||
    !process.env.WEB_ORIGIN?.startsWith("https://") ||
    new URL(process.env.WEB_ORIGIN).origin !== process.env.WEB_ORIGIN)
)
  throw Error("Configure DATABASE_URL and HTTPS WEB_ORIGIN");
if (process.env.DATABASE_URL) {
  const cleanup = () =>
    expireFeedback().catch(() => log.error({ code: "RETENTION_FAILED" }));
  void cleanup();
  setInterval(cleanup, 3600000).unref();
}
createApp(log).listen(
  port,
  process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1",
  () => log.info({ port }, "API listening"),
);
