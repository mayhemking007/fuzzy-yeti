import { pino } from "pino";
import { createApp, readPort } from "./app.ts";

const port = readPort(process.env.PORT);
const log = pino({ base: undefined });
if (
  process.env.NODE_ENV === "production" &&
  (!process.env.WEB_ORIGIN?.startsWith("https://") ||
    new URL(process.env.WEB_ORIGIN).origin !== process.env.WEB_ORIGIN)
)
  throw Error("Configure HTTPS WEB_ORIGIN");
createApp(log).listen(
  port,
  process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1",
  () => log.info({ port }, "API listening"),
);
