import { createHash } from "node:crypto";
import {
  readFileSync,
  writeFileSync,
  readdirSync,
  existsSync,
  realpathSync,
} from "node:fs";
import { join, dirname, resolve } from "node:path";
import { createRequire } from "node:module";
const sharp = createRequire(import.meta.resolve("next"))("sharp");
const env = process.env,
  site = env.NEXT_PUBLIC_SITE_ORIGIN,
  api = env.NEXT_PUBLIC_API_ORIGIN;
for (const origin of [site, api])
  if (
    origin &&
    (!origin.startsWith("https://") || new URL(origin).origin !== origin)
  )
    throw Error("Use a bare HTTPS origin");

if (
  env.RELEASE === "true" &&
  (!site ||
    !api ||
    !env.SITE_OPERATOR ||
    /^[123]x0{8}/.test(env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "") ||
    !env.SITE_JURISDICTION ||
    !/^\S+@\S+\.\S+$/.test(env.NEXT_PUBLIC_CONTACT_EMAIL ?? "") ||
    !/^phc_\w+$/.test(env.NEXT_PUBLIC_POSTHOG_KEY ?? ""))
)
  throw Error("Incomplete release configuration");
const urls = [];
// Use the export's actual hashed font URLs so the first heading needn't wait for CSS discovery.
const fontHints = readdirSync("out/_next/static/media")
  .filter((name) =>
    /^(inter|fraunces)-latin-wght-normal\.[\w-]+\.woff2$/.test(name),
  )
  .map(
    (name) =>
      `<link rel="preload" href="/_next/static/media/${name}" as="font" type="font/woff2" crossorigin>`,
  )
  .join("");
for (const file of readdirSync("out", { recursive: true }).filter((f) =>
  f.endsWith(".html"),
)) {
  const path = join("out", file),
    html = readFileSync(path, "utf8");
  const hashes = [
    ...new Set(
      [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)]
        .filter((m) => m[2] && !m[1].includes(" src="))
        .map(
          (m) =>
            "'sha256-" +
            createHash("sha256").update(m[2]).digest("base64") +
            "'",
        ),
    ),
  ];
  const connect = [
    api ?? (site ? "" : "http://127.0.0.1:4000"),
    env.NEXT_PUBLIC_POSTHOG_KEY ? "https://us.i.posthog.com" : "",
  ].join(" ");
  const policy =
    "default-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'; script-src 'self' https://challenges.cloudflare.com 'wasm-unsafe-eval' " +
    hashes.join(" ") +
    "; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; frame-src 'self' https://challenges.cloudflare.com blob:; img-src 'self' blob: data:; font-src 'self' blob: data:; connect-src 'self' blob: data: " +
    connect;
  writeFileSync(
    path,
    html.replace(
      "<head>",
      '<head><meta http-equiv="Content-Security-Policy" content="' +
        policy +
        '"/>' +
        fontHints,
    ),
  );
  if (
    site &&
    file.endsWith("index.html") &&
    !file.includes("404") &&
    !file.startsWith("feedback") &&
    !file.startsWith("_")
  ) {
    const url =
      site + "/" + file.replaceAll("\\", "/").replace("index.html", "");
    if (!html.includes('rel="canonical" href="' + url + '"'))
      throw Error("Canonical missing for " + file);
    urls.push(url);
  }
}
writeFileSync(
  "out/_headers",
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  X-Frame-Options: DENY
  Content-Security-Policy: frame-ancestors 'none'
`,
);
writeFileSync(
  "out/robots.txt",
  "User-agent: *\n" +
    (site ? "Allow: /\nSitemap: " + site + "/sitemap.xml\n" : "Disallow: /\n"),
);
writeFileSync(
  "out/sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls
      .sort()
      .map((u) => "<url><loc>" + u + "</loc></url>")
      .join("") +
    "</urlset>",
);
await sharp(
  Buffer.from(
    `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="630" fill="#25372d"/><rect x="42" y="42" width="1116" height="546" fill="none" stroke="#c6be99" stroke-width="2"/><path d="M950 42h78v195l-39-34-39 34Z" fill="#9c5e48"/><text x="120" y="320" fill="#fbf9f1" font-family="serif" font-size="145">Fuzzy Yeti</text><text x="130" y="425" font-size="45" fill="#c6be99" font-family="serif">A digital reading workshop</text></svg>`,
  ),
)
  .png()
  .toFile("out/card.png");
const notices = new Map();
function notice(dir) {
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")),
    id = pkg.version ? pkg.name + "@" + pkg.version : pkg.name;
  if (notices.has(id)) return;
  const files = readdirSync(dir).filter(
    (f) =>
      /^(license|licence|notice|ofl)([-.].*)?$/i.test(f) && !f.endsWith(".js"),
  );
  // These npm archives omit the license files. Keep the export build offline.
  // https://github.com/lddubeau/saxes/blob/v6.0.0/LICENSE
  if (id === "saxes@6.0.0")
    files.push(join(process.cwd(), "saxes-6.0.0-LICENSE.txt"));
  if (id === "client-only@0.0.1")
    files.push(join(process.cwd(), "node_modules/react/LICENSE"));
  notices.set(
    id,
    [
      id,
      pkg.license,
      ...files
        .filter((f) => !f.includes("licenses"))
        .map((f) => readFileSync(resolve(dir, f), "utf8")),
    ].join("\n"),
  );
  for (const name of Object.keys(pkg.dependencies ?? {})) {
    let root = dir;
    while (root !== dirname(root)) {
      const dependency = join(root, "node_modules", name);
      if (existsSync(join(dependency, "package.json"))) {
        notice(realpathSync(dependency));
        break;
      }
      root = dirname(root);
    }
  }
}
notice(process.cwd());
notice(realpathSync("node_modules/tailwindcss"));
notices.set(
  "Literata",
  "Literata\n" + readFileSync("public/Literata-LICENSE.txt", "utf8"),
);
writeFileSync(
  "out/notices.txt",
  [...notices.entries()]
    .filter(([id]) => !id.startsWith("@fuzzy-yeti/"))
    .map(([, body]) => body)
    .sort()
    .join("\n\n"),
);
