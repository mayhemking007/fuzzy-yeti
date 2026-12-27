import { pino } from "pino";
import { createApp, readPort } from "./app.ts";

const port = readPort(process.env.PORT);
const log = pino({ base: undefined });
createApp(log).listen(port, "127.0.0.1", () =>
  log.info({ port }, "API listening"),
);
