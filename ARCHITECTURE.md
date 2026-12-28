# Fuzzy Yeti — Architecture

**Status:** Phase 06 creation and article import implemented locally. Physical Kobo verification remains pending. Remaining product libraries and hosting are subject to feasibility testing. REQUIREMENTS.md governs scope.

## System boundaries
Browser handles reading, editing, generation, preview and preferred KEPUB conversion. Static Next.js frontend served by CDN; Express API handles public article retrieval, feedback and optional aggregate stats. PostgreSQL stores limited server records. PostHog receives explicitly allowed analytics/error events. No accounts, book storage, queues or Redis in V1. Native conversion is a conditional alternative, never an automatic upload fallback.

## Stack and repository
TypeScript strict, pnpm workspace, Next.js/React/Tailwind, Node/Express/Zod/Pino, PostgreSQL/Prisma, Vitest/Playwright/EPUBCheck. Prefer functions and composition; use classes when state or dependencies justify them. Suggested layout, created incrementally:
```
apps/web/          # routes, features, workspace, workers
apps/api/          # feature modules, middleware, config
packages/epub-core/ # archive, metadata, chapters, generation, validation
packages/book-renderer/ # renderer adapter if shared boundary warrants it
packages/contracts/ # shared API schemas/types
packages/ui/       # shared UI only when reuse warrants it
tests/fixtures/    # licensed/synthetic books and hostile fixtures
.github/workflows/
```
Keep feature modules together. Separate HTTP handling, input validation, business logic, external adapters and persistence by responsibility. Avoid empty layers, generic repositories and mandatory classes. Keep browser-only APIs out of server imports; use explicit package exports.

## Book engine
Open ZIP → validate archive and resource paths → resolve META-INF/container.xml → parse OPF metadata, manifest and spine → resolve EPUB2 NCX/EPUB3 navigation → expose normalized book model while preserving original resources. Never assume OEBPS directory. Track active edits separately from immutable input. Use stable internal chapter identifiers; a navigation entry may not map one-to-one to a spine document. For unsupported mappings, refuse destructive edits rather than corrupt content. Update references, TOC, manifest and spine together; retain shared assets. Preserve unknown metadata/extensions where possible. Export new archive with correct EPUB mimetype placement and compression rules; validate structure and reopen output. Release object URLs and worker resources.

The Phase 02 decision below records the renderer and archive trials. Keep archive and XML parsing in epub-core and the DOM renderer in the web app. Verify limits before and during inflation, isolate content, disable scripts and external loads, constrain iframe permissions and CSP, and retain hostile regression fixtures. Do not remove DRM.

Kepubify WASM in worker is preferred; test bundle size, memory, cancellation and actual Kobo output. If infeasible, propose native binary with bounded subprocess, isolated temporary storage, explicit consent, timeouts and deletion. No shell interpolation. EPUBCheck runs in CI for supported generated fixtures; runtime structural checks remain necessary.

## Creation and article flow
Tiptap open-source core → sanitized semantic document → XHTML chapters + OPF + nav + embedded assets → EPUB archive → optional KEPUB conversion. Clipboard HTML preferred, plain text fallback; normalize headings, lists, emphasis, tables, quotes, code and captions. Remove site layout/scripts/tracking. Canvas for simple covers. Remote images: controlled browser retrieval after appropriate disclosure or explicit server-assisted retrieval; allow manual upload/omit. Never embed unresolved remote dependencies silently.

Article API validates URL, safely retrieves permitted public page with bounded fetch, parses using JSDOM without script execution, extracts via Mozilla Readability, sanitizes and returns structured content. User edits locally. Preserve source URL/attribution, not in telemetry. No headless browser, paid scraping or paywall bypass. Manual paste never needs backend.

## API contracts (proposed)
| Endpoint | Purpose |
|---|---|
| GET /health | Process liveness |
| GET /ready | Dependency readiness if needed |
| POST /api/v1/articles/extract | Public URL to sanitized article data |
| POST /api/v1/articles/image | Confirmed URL to bounded JPEG or PNG bytes |
| POST /api/v1/feedback | Validated feedback |
| GET /api/v1/stats | Later aggregate metrics |

Success: `{ "success": true, "data": {} }`. Failure: `{ "success": false, "error": { "code": "CONTENT_NOT_FOUND", "message": "..." }, "requestId": "..." }`. Use 400 invalid input, 413 size, 422 unprocessable content, 429 rate limit, 502 upstream failure, 504 timeout, 500 unexpected failure; choose precise status per contract. Error codes include INVALID_URL, ACCESS_DENIED, AUTH_REQUIRED, CONTENT_NOT_FOUND, FETCH_TIMEOUT, PAGE_NOT_FOUND, UNSUPPORTED_CONTENT, CONTENT_TOO_LARGE, RATE_LIMITED. Only assert known causes. Central middleware maps errors, scrubs logs and hides stacks. Shared Zod schemas validate external inputs; do not trust TS types at runtime.

## Storage
Browser memory for active files; IndexedDB for local progress/drafts where supported; localStorage for small preferences. Clear local data explicitly. No cross-device sync. Use local PostgreSQL when feedback requires persistence. Consider Neon for production at launch with independent credentials and data. Feedback fields: UUID, category, message, optional email/tool, status, created_at. Later aggregate stats: metric, value, period_start/end, updated_at; unique metric/period. Delete entries older than 90 days on startup and hourly. No raw analytics duplication or book bytes in DB. Prisma migrations versioned, backward compatible, backups/restore tested.

## Security and reliability
SSRF: HTTP(S) only, reject credentials and private/reserved IP ranges (IPv4/IPv6), validate DNS and each redirect, bind validated destination to actual connection to prevent rebinding, enforce egress restrictions where available. Apply to images too. Limit response bytes, redirects, time, concurrency and requests; no arbitrary proxy. Validate file types, archive paths/count/expanded bytes, image dimensions, memory and processing time. Select numerical limits via tests, document UI limits. HTTPS, restricted CORS, independent secrets, safe logs. Avoid sensitive URLs, content, filenames and email in telemetry; disable session replay/autocapture. No third-party advertising scripts in workspace. Use explicit analytics allowlist and error scrubbing.

## Deployment and costs
Develop and test locally. Use validated configuration to separate local and production values. Keep secrets out of frontend bundles. Add services and dependencies only when needed. CI runs checks without deploying. Prepare manual deployment automation near launch and provision production once V1 is ready.

Cloudflare Pages static export, Render for the Express API and Neon for PostgreSQL are candidates pending eligibility, cost, quota, backup and WASM checks. Static export precludes server actions and SSR. Use the API for server work. Evaluate backend Docker packaging during launch preparation. No paid AI or speculative infrastructure.

## Decision gates
Phase 01 keeps one browser File in the shared layout across client-side navigation. Selection reads at most 58 header bytes and 65,557 trailing bytes. KEPUB is inferred from the filename. ZIP64 and non-standard archives can fail these preliminary checks. A selection grants no permission to render or unpack content. Phase 02 must independently validate archive limits, resources and content isolation.

Allowlisted event names increment in-memory counts. On the configured site only, opt-in enables an explicit PostHog capture request with a random page-session ID, coarse timings, tool, format, processing location and error categories. No SDK, session replay, stack traces or URL capture. Feedback is a separate explicit POST persisted by Prisma. See [release controls](LAUNCH.md).

### Phase 02 reader decision (R-02)

Local Chromium comparison used the same synthetic EPUB 2, EPUB 3 and Kobo-span fixtures. EPUB.js 0.3.93 (BSD-2-Clause) and Foliate.js 1.0.1 (MIT) each opened all three, exposed two top-level entries, loaded a raster image, registered a font, accepted 22px text and reached the next section after a 750px to 350px resize and a switch to scrolling. This was a smoke test, with no maintenance or long-term compatibility guarantee.

Both default book loaders perform their own archive and resource handling. Foliate's tested paginator also enables scripts alongside same-origin access. Routing originals through either would require independently constraining those paths or rebuilding the book first. We chose a small native reflow renderer for the supported subset. This trades publisher layout fidelity for a single audited resource path. Revisit before extending to complex layouts.

- In a duplicate-path trial JSZip 3.10.2 returned eight named entries from nine records. zip.js 2.29.0 (BSD-3-Clause) rejected the ambiguity. In a 2 MiB expansion trial the JSZip whole-buffer call materialized all bytes, while the zip.js stream sink stopped before exceeding its 100,000-byte test budget. Only zip.js ships. Its native build runs locally with CRC, overlap and ambiguity checks. The application bounds declared sizes and each streamed write.
- The limits are 32 MiB input, 2,000 entries, 12 MiB per entry, 96 MiB expanded, 500 spine items, 2,000 navigation links, 3 MiB per XML document, 12 MiB total XML, 180,000 XML nodes/text fragments and depth 80. Opening has a 20-second abort timer. Synchronous layout and parsing can still block the UI. These provisional ceilings need physical mobile testing before launch. A local Chromium trial adding 8,500 paragraphs reached the final chapter in about 1.8 seconds at 390px and 1.6 seconds at 1360px. These are desktop measurements.
- Saxes parses XML without rendering. The reader rebuilds permitted elements and text in a script-disabled sandbox with a restrictive CSP. Internal links resolve against the spine. Only local JPEG and static PNG (8 megapixels each, 24 megapixels combined, 8,192px per dimension) and one optional WOFF2 (2 MiB file, 6 MiB declared expanded size) receive object URLs. URLs are revoked on disposal. Publisher CSS, scripts, external resources and active markup are omitted. SVG-only art, fixed layout, encrypted resources including font obfuscation and complex reading directions have limited or no support.
- Positions use a local SHA-256 file fingerprint and a block anchor. Reflow can shift the precise line. Fonts, margins, mode, spacing and reader appearance are stored independently from the application theme. No book bytes, names or reading positions enter the event counters.

### Phase 03 preview decision (R-03)

The reader passes a starting block and a progress callback into the shared layout engine. Preview reads the initial reader anchor once and keeps a separate anchor, typography and device state in a WeakMap keyed by the selected File. Returning to the reader restores its own saved position. The engine retains its sandbox and resource restrictions. Cover mode hides and disables the reading frame, uses the declared local cover after raster checks and revokes its object URL on disposal.

Reference sizes are portrait panel pixels. Use half of each e-reader dimension for the logical viewport as an explicit approximation. This scaling is a design choice, independent of the host screen density.

| Reference | Panel pixels | Logical viewport |
| --- | --- | --- |
| [Kobo Clara BW](https://uk.kobobooks.com/products/kobo-clara-bw) | 1072 × 1448 | 536 × 724 |
| [Kobo Libra 2](https://gl.kobobooks.com/de/products/kobo-libra-2) | 1264 × 1680 | 632 × 840 |
| [Kobo Sage](https://gl.kobobooks.com/es/products/kobo-sage) | 1440 × 1920 | 720 × 960 |
| Kindle Basic (2024) | 1072 × 1448 | 536 × 724 |
| Kindle Paperwhite (2024) | 1264 × 1680 | 632 × 840 |
| Kindle Scribe (2024) | 1860 × 2480 | 930 × 1240 |

Kindle references use [Amazon’s 2024 model announcement](https://press.aboutamazon.com/canada-press-center/2024/10/amazon-launches-entirely-new-kindle-lineup-including-reimagined-kindle-scribe) and [ComparisonTables for panel pixels](https://comparisontabl.es/kindle-e-readers/). Phone, tablet and desktop are generic CSS viewports. The iframe gets fixed logical dimensions, including on narrow screens. A ResizeObserver fits the bezel to the workspace. Manual zoom adjusts the outer transform only. Grayscale filters only the visible screen. All device frames and orientations are illustrative.

The current input is the active file. Wire real edits and generated output into preview as Phases 04–06 introduce them. Verify actual exports by reopening the output at those gates. Record WASM, hosting, clipboard, database retention and external analytics decisions at their respective gates.

### Phase 04 editor decision (R-04, R-08, R-03)

The shared layout holds the original File, parsed book, draft, last exported revision and undo history in tab memory. Consecutive typing in a field is grouped. Undo keeps up to 50 changes with a 32 MiB budget for distinct historical replacement images. The editor accepts static JPEG and PNG input up to 10 MiB, 25 million pixels and 8,192 pixels per side. Browser decoding verifies dimensions. Canvas resizes replacements above the reader’s 8 million pixel ceiling. Physical mobile memory limits still need verification.

The browser-only epub-core edit entry uses the existing bounded Saxes pass before parsing detached XML documents. It edits the first Dublin Core value for each supported field and preserves other metadata. A draft identifies each spine document by its normalized path. Unambiguous top-level labels and matching plain headings can be renamed. Moving and removing require flat navigation matching the linear spine in all TOCs. Nested or ambiguous mappings, media overlays and retained links can prevent operations. Signed books, multiple renditions, missing navigation and remote manifest resources are outside the supported editing subset.

Cover edits change OPF declarations. Separate cover pages stay intact. Original artwork is retained when another reference or opaque resource could use it. Exports preserve unmodified resource bytes, including Kobo spans, and use zip.js with the uncompressed mimetype first. The editor verifies the new archive, metadata, reading order and changed labels before download. Preview and reader reuse the latest validated archive for that draft. Structural edits can invalidate positions. Local checks do not replace EPUBCheck, verify all possible extensions or certify physical device compatibility.

The Chromium export tests run EPUBCheck 5.2.1 with Java 21 when EPUBCHECK_JAR is set. CI downloads the pinned validator and verifies its checksum. Java and EPUBCheck are development tools only.

### Phase 05 conversion decision (R-05, R-03, R-08, R-09)

Use [Kepubify 5.1.0](https://github.com/pgaskin/kepubify/tree/v5.1.0/js) locally. The MIT license accompanies the package files. Next configuration copies the ES modules, WASM and license into an ignored public directory for development and static builds. The dedicated module worker loads these same-origin files on demand. Serve WASM as application/wasm. The 1,190,586-byte module (658,831 bytes gzip in a local test) fits the [Cloudflare Pages 25 MiB asset limit](https://developers.cloudflare.com/pages/platform/limits/). Hosting remains unprovisioned. There is no native fallback or upload endpoint.

The reader validates the input archive first. The converter requires one unsigned rendition, local manifest entries and linked navigation. Existing Kobo markup or a KEPUB filename prevents repeat conversion. Active edits use the editor’s validated archive. One conversion runs at a time with a provisional 60-second timeout. Termination on cancel, navigation or worker completion releases WASM memory. Warnings abort conversion. Raw paths, book data and engine messages stay out of event counters. The latest verified File lives in the tab until replacement, clearing, draft change or reload. Reader and preview open that exact File with a separate fingerprint and device session.

Kepubify's automatic dummy page caused an empty-title EPUBCheck error. Disable it and verify first-page rendering on hardware. For EPUB 2 only, translate the generated UTF-8 declaration to http-equiv, remove the injected style class while retaining its CSS, and remove the EPUB 3 cover-image property while retaining the legacy cover metadata. Repack with the existing ZIP writer. These adjustments resolved seven EPUBCheck errors in the three-chapter NCX fixture. Reopen the final output and compare title, author, language, cover, spine, navigation, normalized body text, manifest resources and non-XHTML bytes. Require Kobo reading spans. These checks cover the supported subset, not every possible extension.

In local desktop Chromium, isolated worker runs on the sample, a nested navigation fixture and edited EPUB 2 and 3 fixtures took about 41–121 ms and reported 3.5 MiB WASM memory. A synthetic 31,374,381-byte EPUB with repeated image assets took about 209 ms and reported 7 MiB. Measurements exclude application validation, repacking, preview, browser memory and physical mobile testing. Both input and output must fit existing 32 MiB archive and reader limits. Repeat on target hardware before launch.

### Phase 06 creation and import (R-06, R-07, R-08, R-09)

The two creation routes share one tab-only manuscript in the existing shell. Tiptap StarterKit, TableKit and a local image node produce structured JSON. Clipboard HTML is parsed into inert template contents and rebuilt from supported semantic elements. Plain text is inserted as text nodes. Drop events in the writing surface are suppressed. Images pasted as bytes or added through the picker are validated locally. Supported embedded data is retained. Remote URLs remain placeholders until explicitly selected and confirmed. The preview and reader use the actual generated EPUB. Changing the manuscript invalidates the active generated book and its conversion.

The generator in epub-core writes escaped semantic XHTML, EPUB 3 package metadata, ordered spine, navigation, CSS and local image resources through the existing zip.js writer. It appends a supplied source URL to the final chapter and includes dc:source. Canvas covers capture the current title and author. Unsupported image references block export until replaced or omitted. Superscript and subscript text survive supported paste. Footnote backlinks and source-specific typography may be lost.

Provisional ceilings include 500 chapters, 60,000 document nodes, nesting depth 40, 3 million text characters, 30 images and 20 MiB of image data including the cover. Existing XML and archive limits also apply. Undo history retains up to 40 grouped changes with a separate approximate 40 MiB image budget. No draft content is persisted or sent with counters.

Both API actions accept only a JSON object with a URL. The client omits credentials and referrers. The server allows only public HTTP(S) destinations on standard ports. It checks every resolved address with ipaddr.js, rejects mixed public/private answers and pins an approved address to a fresh Node HTTP(S) request via its lookup callback. This preserves hostname and TLS checks. It revalidates each redirect, rejects HTTPS downgrades and forwards no user cookies or authorization. This approach follows the [OWASP SSRF prevention guidance](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).

Limits are three redirects, 5 MiB per identity-encoded response, a 15-second server deadline, four concurrent requests, and per-peer minute limits of 10 articles and 30 images. The in-memory client map is bounded to 1,000 entries. Production proxy topology and egress controls need verification before launch. No database or queue is involved. JSDOM and Mozilla Readability run in a short-lived worker with heap limits, no script execution and no subresource loading. The API rebuilds allowlisted article markup, resolves links, and returns source and publication metadata where available. Image retrieval checks response type, signature, dimensions and an 8-megapixel ceiling before browser validation. The server retains no article bodies. Request logs and session counters exclude content and URLs.

Keyboard copy/paste testing in desktop Playwright preserved rich formatting in Chromium and Firefox. Windows WebKit supplied plain text and empty HTML for the test selection. Separate rich HTML, image bytes, missing-image and consent fixtures cover all three engines. Google Docs, native Word, physical mobile and Kobo checks remain unverified.
