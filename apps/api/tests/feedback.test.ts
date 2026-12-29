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
const contact = {
  id: crypto.randomUUID(),
  category: "contact",
  message: "private hello",
  name: "Reader",
  subject: "Books",
};
it("keeps personal fields separate from product feedback", () =>
  exercise(async (send) => {
    for (const data of [
      { ...note, name: "Reader" },
      { ...contact, tool: "epub-reader" },
      { ...contact, subject: "x".repeat(151) },
      { ...contact, name: "x".repeat(101) },
      { ...contact, message: " " },
    ])
      expect((await send(data)).status).toBe(400);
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
        expect((await send(contact)).status).toBe(201);
        expect(
          await db.feedback.findUnique({ where: { id: contact.id } }),
        ).toMatchObject({ ...contact, email: null, tool: null });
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
      await db.feedback.deleteMany({
        where: { id: { in: [note.id, contact.id] } },
      });
      await db.$disconnect();
    }
  },
);
