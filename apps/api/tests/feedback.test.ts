import { it, expect } from "vitest";
import { once } from "node:events";
import { pino } from "pino";
import { createApp } from "../src/app.ts";
import { db, expireFeedback } from "../src/feedback.ts";

async function exercise(
  run: (
    send: (data: unknown, origin?: string) => Promise<Response>,
  ) => Promise<void>,
) {
  let logs = "";
  const server = createApp(
    pino(
      {},
      {
        write(s: string) {
          logs += s;
        },
      },
    ),
  ).listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const addr = server.address();
    if (!addr || typeof addr === "string") throw Error();
    await run((data, origin = "http://localhost:3000") =>
      fetch("http://127.0.0.1:" + addr.port + "/api/v1/feedback", {
        method: "POST",
        headers: { origin, "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    );
    expect(logs).not.toMatch(/private|example\.org|epub-reader/);
  } finally {
    server.close();
  }
}
const note = {
  id: crypto.randomUUID(),
  message: "private note",
  category: "bug",
  tool: "epub-reader",
  email: "private@example.org",
} as const;
it("bounds feedback, rejects attachments, invalid fields and foreign origins", () =>
  exercise(async (send) => {
    expect((await send(note, "https://elsewhere.invalid")).status).toBe(403);
    for (const data of [
      { attachment: "file" },
      { message: " " },
      { message: "a".repeat(5001) },
      { email: "bad" },
    ])
      expect((await send({ ...note, ...data })).status).toBe(400);
    expect((await send({ ...note, message: "a".repeat(33000) })).status).toBe(
      413,
    );
    expect((await send(note)).status).toBe(429);
  }));
it.skipIf(process.env.FEEDBACK_DB_TEST !== "1")(
  "persists once and purges old feedback",
  async () => {
    const url = new URL(process.env.DATABASE_URL!);
    if (
      !["127.0.0.1", "localhost"].includes(url.hostname) ||
      url.pathname !== "/fy_test"
    )
      throw Error("Requires isolated local fy_test");
    try {
      await exercise(async (send) => {
        const response = await send(note);
        expect(response.status).toBe(201);
        expect(await response.text()).not.toContain("private");
        expect((await send(note)).status).toBe(409);
        const where = { id: note.id };
        expect(await db.feedback.findUnique({ where })).toMatchObject({
          ...note,
          status: "open",
        });
        await expireFeedback();
        await db.feedback.update({
          where,
          data: { createdAt: new Date(Date.now() - 91 * 86400000) },
        });
        await expireFeedback();
        expect(await db.feedback.findUnique({ where })).toBeNull();
      });
    } finally {
      await db.feedback.deleteMany({ where: { id: note.id } });
      await db.$disconnect();
    }
  },
);
