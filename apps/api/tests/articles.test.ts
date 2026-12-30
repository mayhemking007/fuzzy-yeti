import { it, expect } from "vitest";
import { once } from "node:events";
import { createServer, type IncomingMessage } from "node:http";
import { Readable } from "node:stream";
import express from "express";
import { articles } from "../src/articles.ts";
import {
  retrieve,
  publicAddress,
  target,
  RetrievalError,
} from "../src/retrieve.ts";

it("bounds concurrent article work, leaves room for images and releases timed-out slots", async () => {
  let unblock!: () => void;
  const hold = new Promise<void>((resolve) => {
    unblock = resolve;
  });
  let ready!: () => void;
  const saturated = new Promise<void>((resolve) => {
    ready = resolve;
  });
  let started = 0;
  const app = express();
  app.use(
    articles(async (_url, image) => {
      if (image) throw new RetrievalError("NOT_FOUND");
      if (++started === 2) ready();
      await hold;
      throw new RetrievalError("TIMEOUT");
    }),
  );
  const server = createServer(app).listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error();
    const post = async (path = "extract") => {
      const response = await fetch(
        "http://127.0.0.1:" + address.port + "/" + path,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: "https://example.org/story" }),
        },
      );
      await response.text();
      return response.status;
    };
    const pending = Promise.all([post(), post()]);
    await saturated;
    expect(await post()).toBe(429);
    expect(await post("image")).toBe(422);
    expect(started).toBe(2);
    unblock();
    expect(await pending).toEqual([504, 504]);
    expect(await post()).toBe(504);
    expect(started).toBe(3);
  } finally {
    unblock();
    server.close();
  }
});

it.each([
  "127.0.0.1",
  "0.0.0.0",
  "10.0.0.2",
  "169.254.169.254",
  "192.0.2.1",
  "192.168.1.1",
  "100.64.0.1",
  "::1",
  "::",
  "::ffff:8.8.8.8",
  "fc00::1",
  "fe80::1",
  "2001:db8::1",
  "ff02::1",
  "64:ff9b::1",
])("blocks non-public %s", (address) =>
  expect(publicAddress(address)).toBe(false),
);
it.each([
  "file:///tmp/test",
  "data:text/html,x",
  "http://user:password@example.org",
  "http://example.org:8080",
  "invalid",
])("rejects unsafe URL %s", (url) => expect(() => target(url)).toThrow());
const signal = new AbortController().signal;
const dns = async () => ["93.184.216.34"];
function response(status: number, extra = {}, data = "hello") {
  return Object.assign(Readable.from([Buffer.from(data)]), {
    headers: { "content-type": "text/html", ...extra },
    statusCode: status,
  }) as unknown as IncomingMessage;
}
it("rejects mixed answers before connection", async () => {
  await expect(
    retrieve(
      "https://example.org",
      false,
      signal,
      async () => ["8.8.8.8", "127.0.0.1"],
      async () => {
        throw new Error("unexpected connection");
      },
    ),
  ).rejects.toMatchObject({ code: "ACCESS_DENIED" });
});
it("pins the approved address and rechecks every redirect", async () => {
  let lookups = 0,
    sent = 0;
  await expect(
    retrieve(
      "https://example.org",
      false,
      signal,
      async () => (++lookups === 1 ? dns() : ["10.0.0.1"]),
      async (_url, ip) => {
        expect(ip).toBe("93.184.216.34");
        sent++;
        return response(302, { location: "/next" });
      },
    ),
  ).rejects.toMatchObject({ code: "ACCESS_DENIED" });
  expect(sent).toBe(1);
});
it("limits redirects, response size and content types", async () => {
  for (const [code, res] of [
    ["TOO_LARGE", () => response(200, { "content-length": "7000000" })],
    ["TOO_LARGE", () => response(200, {}, "a".repeat(5300000))],
    [
      "UNSUPPORTED_CONTENT",
      () => response(200, { "content-type": "application/json" }),
    ],
    ["UPSTREAM_FAILURE", () => response(302, { location: "/cycle" })],
    ["NOT_FOUND", () => response(404)],
    ["AUTH_REQUIRED", () => response(401)],
    ["ACCESS_DENIED", () => response(403)],
    ["RATE_LIMITED", () => response(429)],
  ] as const)
    await expect(
      retrieve("https://example.org", false, signal, dns, async () => res()),
    ).rejects.toMatchObject({ code });
});
it("extracts only readable markup, limits requests and validates images", async () => {
  const app = express();
  const page =
    '<html><head><title>Mountain diary</title><meta name="author" content="Mae"/></head><body><article><h1>Mountain diary</h1><p onclick="attack()">' +
    "An afternoon among the quiet peaks, with a light breeze. ".repeat(15) +
    '</p><script>throw 1</script><p><a href="/path">Directions</a><img src="/peak.jpg" onerror="attack()"/><img width="1" src="/track"/></p></article></body></html>';
  app.use(
    articles(async (url, image) => ({
      url,
      type: image ? "image/png" : "text/html",
      bytes: Buffer.from(image ? "fake" : page),
    })),
  );
  const server = createServer(app).listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error();
    const post = (
      path: string,
      body: object,
      origin = "http://127.0.0.1:3000",
    ) =>
      fetch("http://127.0.0.1:" + address.port + "/" + path, {
        method: "POST",
        headers: { Origin: origin, "content-type": "application/json" },
        body: JSON.stringify(body),
      });
    const params = { url: "https://example.org/story" };
    const r = await post("extract", params);
    const json = await r.json();
    expect(json.success, JSON.stringify(json.error)).toBe(true);
    expect(json.data.title).toBe("Mountain diary");
    expect(json.data.content).toContain("https://example.org/path");
    expect(json.data.content).not.toMatch(/script|onclick|track|onerror/);
    expect(json.data.images).toEqual(["https://example.org/peak.jpg"]);
    expect((await post("image", params)).status).toBe(422);
    expect(
      (await post("extract", params, "https://elsewhere.invalid")).status,
    ).toBe(403);
    expect((await post("extract", { ...params, text: "secret" })).status).toBe(
      400,
    );
  } finally {
    server.close();
  }
}, 15000);
it("limits per-client requests before retrieval", async () => {
  let n = 0;
  const app = express().use(
    articles(async () => {
      n++;
      throw new Error("private details");
    }),
  );
  const server = createServer(app).listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error();
    for (let i = 0; i < 11; i++) {
      const res = await fetch("http://127.0.0.1:" + address.port + "/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: "https://example.org" }),
      });
      expect(res.status).toBe(i === 10 ? 429 : 502);
      expect(await res.text()).not.toContain("private details");
    }
    expect(n).toBe(10);
  } finally {
    server.close();
  }
});
