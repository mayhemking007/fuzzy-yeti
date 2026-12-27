import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { request as http, type IncomingMessage } from "node:http";
import { request as https } from "node:https";
import ipaddr from "ipaddr.js";

export const failures = {
  INVALID_URL: [
    400,
    "Enter a public HTTP or HTTPS URL without credentials or a custom port.",
  ],
  ACCESS_DENIED: [422, "Access was denied. Try a permitted public article."],
  AUTH_REQUIRED: [422, "This page requires authentication."],
  NOT_FOUND: [422, "That page was not found. Check the URL."],
  CONTENT_NOT_FOUND: [422, "No readable article was found."],
  UNSUPPORTED_CONTENT: [
    422,
    "Choose an HTML article or a supported JPEG or PNG image.",
  ],
  TOO_LARGE: [413, "The response exceeds the size or complexity limit."],
  RATE_LIMITED: [429, "Too many requests. Wait a minute and try again."],
  TIMEOUT: [504, "Retrieval timed out. Try again later."],
  UPSTREAM_FAILURE: [
    502,
    "The page could not be retrieved. Check the address or try again.",
  ],
} as const;
export class RetrievalError extends Error {
  code: keyof typeof failures;
  constructor(code: keyof typeof failures) {
    super(failures[code][1]);
    this.code = code;
  }
}
const max = 5 * 1024 * 1024;
export function target(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new RetrievalError("INVALID_URL");
  }
  if (
    raw.length > 4096 ||
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.port ||
    !url.hostname ||
    url.hostname.endsWith(".local") ||
    url.hostname === "localhost"
  )
    throw new RetrievalError("INVALID_URL");
  url.hash = "";
  return url;
}
export function publicAddress(address: string) {
  if (!isIP(address) || address === "168.63.129.16") return false;
  const parsed = ipaddr.parse(address);
  return (
    parsed.range() === "unicast" &&
    (parsed.kind() === "ipv4" || (parsed.toByteArray()[0] & 224) === 32)
  );
}
async function resolve(host: string) {
  return isIP(host)
    ? [host]
    : (await lookup(host, { all: true })).map((r) => r.address);
}
function connect(
  url: URL,
  address: string,
  signal: AbortSignal,
  image: boolean,
) {
  // The custom lookup only returns the previously validated IP. URL retains the
  // original hostname for Host, certificate checks and SNI. No socket pooling.
  return new Promise<IncomingMessage>((done, reject) => {
    const send = url.protocol === "https:" ? https : http;
    const request = send(
      url,
      {
        agent: false,
        signal,
        family: isIP(address),
        lookup: (_host, _options, cb) => cb(null, address, isIP(address)),
        headers: {
          Accept: image
            ? "image/jpeg, image/png"
            : "text/html, application/xhtml+xml",
          "Accept-Encoding": "identity",
          "User-Agent": "FuzzyYeti/1.0 (article import)",
        },
      },
      done,
    );
    request.on("error", reject);
    request.end();
  });
}
export async function retrieve(
  raw: string,
  image: boolean,
  signal: AbortSignal,
  dns = resolve,
  send = connect,
) {
  let url = target(raw);
  for (let step = 0; step <= 3; step++) {
    signal.throwIfAborted();
    const host = url.hostname.replace(/^\[|\]$/g, "");
    const addresses = await dns(host);
    signal.throwIfAborted();
    if (!addresses.length || addresses.some((a) => !publicAddress(a)))
      throw new RetrievalError("ACCESS_DENIED");
    const response = await send(
      url,
      addresses.find((a) => isIP(a) === 4) ?? addresses[0],
      signal,
      image,
    );
    try {
      const status = response.statusCode ?? 0;
      if (
        [301, 302, 303, 307, 308].includes(status) &&
        response.headers.location
      ) {
        const next = target(new URL(response.headers.location, url).href);
        if (url.protocol === "https:" && next.protocol === "http:")
          throw new RetrievalError("ACCESS_DENIED");
        url = next;
        continue;
      }
      if (status === 401 || status === 407)
        throw new RetrievalError("AUTH_REQUIRED");
      if (status === 403 || status === 451)
        throw new RetrievalError("ACCESS_DENIED");
      if (status === 404 || status === 410)
        throw new RetrievalError("NOT_FOUND");
      if (status === 429) throw new RetrievalError("RATE_LIMITED");
      if (status !== 200) throw new RetrievalError("UPSTREAM_FAILURE");
      const type =
        response.headers["content-type"]?.split(";")[0].trim().toLowerCase() ??
        "";
      if (
        !(
          image
            ? ["image/jpeg", "image/png"]
            : ["text/html", "application/xhtml+xml"]
        ).includes(type) ||
        (response.headers["content-encoding"] ?? "identity") !== "identity"
      )
        throw new RetrievalError("UNSUPPORTED_CONTENT");
      if (Number(response.headers["content-length"]) > max)
        throw new RetrievalError("TOO_LARGE");
      const chunks: Buffer[] = [];
      let length = 0;
      for await (const chunk of response) {
        if ((length += chunk.length) > max)
          throw new RetrievalError("TOO_LARGE");
        chunks.push(chunk);
      }
      const charset = /charset\s*=\s*["']?([\w.-]{1,40})/i.exec(
        response.headers["content-type"] ?? "",
      )?.[1];
      return {
        url: url.href,
        bytes: Buffer.concat(chunks),
        type,
        ...(charset ? { charset } : {}),
      };
    } finally {
      response.destroy();
    }
  }
  throw new RetrievalError("UPSTREAM_FAILURE");
}
