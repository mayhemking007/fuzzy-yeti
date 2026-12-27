# Fuzzy Yeti — Architecture

**Status:** Local static Next.js export and Express health endpoint verified in Phase 00. Product libraries and hosting remain subject to feasibility testing. REQUIREMENTS.md governs scope.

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

Evaluate EPUB.js vs Foliate.js with EPUB2/3, KEPUB, images, fonts, pagination, scrolling and viewport controls. Wrap selected renderer behind a small interface for open/navigation/preferences/dispose. Use JSZip or safer bounded archive alternative; XML DOM APIs or appropriate parser, DOMPurify for context-specific sanitization. Verify archive limits before and during inflation; do not rely solely on compressed size. Isolate untrusted XHTML/CSS, disable scripts and external network loads, constrain iframe permissions and CSP. Test malicious content and resource references. Do not remove DRM.

Kepubify WASM in worker is preferred; test bundle size, memory, cancellation and actual Kobo output. If infeasible, propose native binary with bounded subprocess, isolated temporary storage, explicit consent, timeouts and deletion. No shell interpolation. EPUBCheck runs in CI for supported generated fixtures; runtime structural checks remain necessary.

## Creation and article flow
Tiptap open-source core → sanitized semantic document → XHTML chapters + OPF + nav + embedded assets → EPUB archive → optional KEPUB conversion. Clipboard HTML preferred, plain text fallback; normalize headings, lists, emphasis, tables, quotes, code and captions. Remove site layout/scripts/tracking. Canvas for simple covers. Remote images: controlled browser retrieval after appropriate disclosure or explicit server-assisted retrieval; allow manual upload/omit. Never embed unresolved remote dependencies silently.

Article API validates URL, safely retrieves permitted public page with bounded fetch, parses using JSDOM without script execution, extracts via Mozilla Readability, sanitizes and returns structured content. User edits locally. Preserve source URL/attribution, not in telemetry. No headless browser, paid scraping or paywall bypass. Manual paste never needs backend.

## API contracts (proposed)
| Endpoint | Purpose |
|---|---|
| GET /health | Process liveness |
| GET /ready | Dependency readiness if needed |
| POST /api/v1/articles/extract | URL to sanitized article data |
| POST /api/v1/feedback | Validated feedback |
| GET /api/v1/stats | Later aggregate metrics |

Success: `{ "success": true, "data": {} }`. Failure: `{ "success": false, "error": { "code": "CONTENT_NOT_FOUND", "message": "..." }, "requestId": "..." }`. Use 400 invalid input, 413 size, 422 unprocessable content, 429 rate limit, 502 upstream failure, 504 timeout, 500 unexpected failure; choose precise status per contract. Error codes include INVALID_URL, ACCESS_DENIED, AUTH_REQUIRED, CONTENT_NOT_FOUND, FETCH_TIMEOUT, PAGE_NOT_FOUND, UNSUPPORTED_CONTENT, CONTENT_TOO_LARGE, RATE_LIMITED. Only assert known causes. Central middleware maps errors, scrubs logs and hides stacks. Shared Zod schemas validate external inputs; do not trust TS types at runtime.

## Storage
Browser memory for active files; IndexedDB for local progress/drafts where supported; localStorage for small preferences. Clear local data explicitly. No cross-device sync. Use local PostgreSQL when feedback requires persistence. Consider Neon for production at launch with independent credentials and data. Proposed feedback fields: UUID, category, message, optional email/tool, status, created_at. Later aggregate stats: metric, value, period_start/end, updated_at; unique metric/period. Define retention and deletion before launch. No raw analytics duplication or book bytes in DB. Prisma migrations versioned, backward compatible, backups/restore tested.

## Security and reliability
SSRF: HTTP(S) only, reject credentials and private/reserved IP ranges (IPv4/IPv6), validate DNS and each redirect, bind validated destination to actual connection to prevent rebinding, enforce egress restrictions where available. Apply to images too. Limit response bytes, redirects, time, concurrency and requests; no arbitrary proxy. Validate file types, archive paths/count/expanded bytes, image dimensions, memory and processing time. Select numerical limits via tests, document UI limits. HTTPS, restricted CORS, independent secrets, safe logs. Avoid sensitive URLs, content, filenames and email in telemetry; disable session replay/autocapture. No third-party advertising scripts in workspace. Use explicit analytics allowlist and error scrubbing.

## Deployment and costs
Develop and test locally. Use validated configuration to separate local and production values. Keep secrets out of frontend bundles. Add services and dependencies only when needed. CI runs checks without deploying. Prepare manual deployment automation near launch and provision production once V1 is ready.

Cloudflare Pages static export, Render for the Express API and Neon for PostgreSQL are candidates pending eligibility, cost, quota, backup and WASM checks. Static export precludes server actions and SSR. Use the API for server work. Evaluate backend Docker packaging during launch preparation. No paid AI or speculative infrastructure.

## Decision gates
Phase 01 keeps one browser File in the shared layout across client-side navigation. Selection reads at most 58 header bytes and 65,557 trailing bytes. KEPUB is inferred from the filename. ZIP64 and non-standard archives can fail these preliminary checks. A selection grants no permission to render or unpack content. Phase 02 must independently validate archive limits, resources and content isolation.

Explicit events increment allowlisted in-memory counts only. The theme preference uses localStorage when available. No external telemetry or feedback delivery is configured. Review consent, retention, event fields and hosting before enabling delivery.

Record renderer, archive safety, WASM, static hosting, clipboard compatibility, processing limits, database retention and analytics choices with evidence in this document. No tests or provider provisioning have been performed by this specification.
