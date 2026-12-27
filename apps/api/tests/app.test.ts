import { once } from "node:events";
import { createServer } from "node:http";
import express from "express";
import { pino } from "pino";
import { expect, it } from "vitest";
import { createApp, handleError, readPort } from "../src/app.ts";

it("accepts a valid port and defaults to 4000", () => {
  expect(readPort(undefined)).toBe(4000);
  expect(readPort("8080")).toBe(8080);
});
it.each(["", "0", "-1", "1.5", "65536", "secret"])(
  "rejects invalid port %s",
  (value) => {
    expect(() => readPort(value)).toThrow(
      /^PORT must be an integer from 1 to 65535$/,
    );
  },
);

async function request(app: express.Express, path: string) {
  const server = createServer(app).listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string")
      throw new Error("Missing test port");
    const res = await fetch("http://127.0.0.1:" + address.port + path);
    return {
      status: res.status,
      id: res.headers.get("x-request-id"),
      body: await res.json(),
    };
  } finally {
    server.close();
  }
}

it("reports liveness", async () => {
  const response = await request(
    createApp(pino({ enabled: false })),
    "/health",
  );
  expect(response.status).toBe(200);
  expect(response.body).toEqual({ success: true, data: { status: "ok" } });
});

it("correlates errors without logging paths or queries", async () => {
  let logs = "";
  const app = createApp(
    pino(
      {},
      {
        write(line: string) {
          logs += line;
        },
      },
    ),
  );
  const { id, status, body } = await request(app, "/private.epub?url=secret");
  expect(status).toBe(404);
  expect(id).toBeTruthy();
  expect(body).toEqual({
    success: false,
    error: { code: "NOT_FOUND", message: "Resource not found." },
    requestId: id,
  });
  expect(JSON.parse(logs)).toMatchObject({
    requestId: id,
    status,
    code: "NOT_FOUND",
  });
  expect(logs).not.toMatch(/private|secret/);
});

it("hides internal exceptions", async () => {
  const app = express();
  app.use((_req, res) => {
    res.locals.requestId = "test";
    throw new Error("private");
  });
  app.use(handleError);
  const { status, body } = await request(app, "/");
  expect(status).toBe(500);
  expect(body).toEqual({
    success: false,
    error: { code: "INTERNAL_ERROR", message: "Unexpected server error." },
    requestId: "test",
  });
});
