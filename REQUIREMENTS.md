# Product Requirements — Fuzzy Yeti

**Version:** 1.1 (revised development and release workflow)  
**Status:** Ready for implementation; technical choices subject to feasibility testing  
**Product name:** Fuzzy Yeti — a digital reading workshop.

## 1. Purpose and authority

This document is the primary requirements reference for Codex and human contributors. It defines product scope, expected behavior, constraints and release criteria. It does not prescribe every implementation detail. PRODUCT.md, DESIGN.md, ARCHITECTURE.md, ENGINEERING.md and ROADMAP.md will elaborate on this baseline. If implementation reveals a conflict or infeasible requirement, document the finding and obtain approval before changing scope. Do not silently replace requirements or introduce speculative infrastructure.

**Requirement terminology:** MUST denotes a V1 requirement; SHOULD denotes a preferred approach that may be changed with justification; LATER denotes explicitly deferred work. Proposed dependencies and hosting providers are not commitments until validated.

## 2. Product vision

Build a public, useful digital reading workshop for people who read, create and manage ebooks. It should be a real consumer product rather than a portfolio demonstration. Readers should be able to bring an existing book, create one from text or an article, customize it, preview it and take it to their preferred reading device.

The initial audience is Kobo and other e-reader owners, as well as people who read on desktop, tablet and mobile. The product should remain useful without registration or payment. Its distinguishing value is the integrated workflow rather than the number of standalone conversion tools: import or create → refine → preview → export → read.

Prioritize shipping useful functionality, learning from actual usage and iterating. Do not delay launch for speculative scalability, monetization or perfect optimization. Reliability, privacy, accessibility and correctness are launch requirements.

## 3. V1 scope and priorities

| ID | Capability | V1 outcome |
|---|---|---|
| R-01 | Application shell and tool discovery | Immediately understandable, responsive workshop |
| R-02 | EPUB/KEPUB reader | Read supported DRM-free books locally |
| R-03 | Device preview | Approximate reading experience across device presets |
| R-04 | Book editor | Modify metadata, cover and chapter structure |
| R-05 | EPUB to KEPUB | Export a Kobo-compatible converted book |
| R-06 | Text to EPUB | Create a book using a rich text editor |
| R-07 | Article to EPUB | URL extraction and independent rich-text paste workflow |
| R-08 | Shared workspace and export | Reuse book state across tools without repeated uploads |
| R-09 | Privacy, feedback and analytics | Transparent processing and actionable product insights |
| R-10 | Support and discovery | Donation CTA, SEO pages and feedback |
| R-11 | Engineering and release | Repeatable local verification, CI and approved production releases |

All listed capabilities are intended for V1. Implement in vertical slices and verify each locally and in CI. If feasibility requires reducing scope, explicitly agree on the change rather than silently omitting a feature.

## 4. Functional requirements

### R-01 — Application shell and discovery

- MUST make the primary purpose and next action understandable within a few seconds; prioritize utility over a marketing hero.
- MUST provide a universal EPUB/KEPUB file entry point with drag-and-drop and file selection. Recognize supported formats using content checks as well as filename hints; reject unsupported or invalid inputs with actionable errors.
- MUST offer relevant actions after import: read, edit, preview and convert where applicable.
- MUST provide direct entry points for article import and text creation, plus a sample public-domain or appropriately licensed book that works without uploading a file.
- MUST provide persistent desktop navigation grouped into Read, Edit, Create and Convert, with responsive drawer or compact navigation on smaller screens.
- MUST expose individual tool pages with descriptive titles and direct CTAs. SHOULD provide tool search and local recent/favorite tools if they do not delay core delivery.
- MUST handle empty, loading, success, error and unsupported states. Avoid dead-end flows.

### R-02 — Reader

- MUST open supported DRM-free EPUB 2, EPUB 3 and KEPUB books; establish actual compatibility using fixtures. Do not promise support for every layout or extension.
- MUST provide table of contents, chapter navigation, paginated and continuous scrolling modes, and reading progress.
- MUST allow adjustment of font family, font size, margins and line spacing, with light, dark and sepia reading appearances.
- MUST provide a distraction-free reading mode and responsive reading surface.
- MUST save reading preferences and progress locally where supported; explain storage limitations and provide a way to clear local data. Do not imply that books or progress synchronize across devices.
- MUST isolate untrusted book content and prevent scripts or unsolicited remote resource requests.
- Acceptance: a user can open a representative book, navigate chapters, change typography and resume locally saved progress after reopening the same book. No book bytes are uploaded for local reading.

### R-03 — Device preview

- MUST offer Kobo, Kindle, mobile, tablet and desktop viewport presets, including grayscale simulation for e-ink.
- MUST allow typography, margin and spacing adjustments and cover preview.
- MUST reuse the reading engine where practical and display current edits or actual generated output, including converted KEPUB where supported.
- MUST label previews as approximations, not device emulators. Device settings must not silently alter exported content or app appearance.
- Acceptance: switching presets changes the reading viewport and appearance without losing book state; actual export can be reopened for inspection.

### R-04 — Book editor

- MUST edit title, author, description and language metadata.
- MUST allow cover replacement and removal, with preview and supported image input validation.
- MUST allow chapter removal, renaming and reordering. Define chapter mapping using spine and navigation structure; preserve unrelated content and shared resources.
- MUST update affected manifest, spine, navigation/TOC and references consistently. Handle EPUB 2 NCX and EPUB 3 navigation as applicable. Chapter deletion must not remove resources still referenced elsewhere.
- MUST provide live or promptly refreshed preview and undo/reset of edits within the active session.
- MUST preserve the original file; exports are new files. Do not silently discard unsupported content.
- Acceptance: metadata, cover and chapter changes survive export and reopening; supported fixtures pass structural validation and regression tests.

### R-05 — EPUB to KEPUB conversion

- MUST convert supported DRM-free EPUB files into valid Kobo-compatible KEPUB output (appropriate .kepub.epub filename).
- SHOULD use Kepubify in browser WebAssembly, isolated in a worker where practical. If infeasible, use a native server-side converter with explicit upload disclosure and user consent. No silent fallback to upload.
- MUST support preview and download of the converted output, with useful failure messages.
- MUST verify representative output on a physical Kobo before claiming compatibility. Kindle preview does not imply native Kindle conversion or exact rendering.
- Acceptance: representative EPUB fixtures convert, reopen and work on the target Kobo; original files remain unchanged.

### R-06 — Text to EPUB

- MUST provide a rich text editor for writing or pasting content, not merely a plain textarea.
- MUST support paragraphs, headings, bold, italic, underline, links, ordered/unordered lists, blockquotes, images, captions, tables and code blocks where representable in reflowable EPUB. Footnotes are best-effort where supported.
- MUST support multiple chapters, chapter titles, generated TOC, title/author metadata and custom or simple typographic covers.
- MUST generate a valid reflowable EPUB and offer KEPUB export through the shared converter.
- SHOULD use Tiptap open-source core and shared EPUB packaging logic; do not introduce paid editor features without approval.
- Acceptance: formatted pasted or authored content produces an offline-readable book with meaningful structure, embedded images and working navigation.

### R-07 — Article to EPUB

- MUST present URL input and a rich-text manual paste editor together from the start (side by side on desktop, stacked on mobile). Manual input is a first-class workflow and does not require a URL or a failed import.
- MUST attempt extraction of readable content from permitted public pages through the backend, returning title, author, content, images and source attribution when available. Preserve meaningful links and hierarchy.
- MUST populate the same editor on success. Do not overwrite existing user edits without confirmation.
- MUST show an actionable reason on failure when known, retain the entered URL and offer manual paste immediately. Do not claim a paywall or access restriction unless reliably identified.
- MUST preserve semantic clipboard HTML when available, with plain-text fallback. Preserve headings, paragraphs, emphasis, lists, quotations, links, images, captions, tables and code blocks as supported; strip ads, navigation, tracking, scripts and website-specific layout. Preserve reading structure rather than exact website styling.
- MUST allow users to refine extracted or pasted content, edit metadata, customize cover, preview and export EPUB/KEPUB using the shared creation engine.
- MUST embed successfully imported images for offline reading. Clipboard image bytes may be handled locally; remote images require controlled retrieval. Disclose server-assisted image retrieval before sending URLs; allow manual upload or omission when inaccessible. Do not silently fetch tracking resources.
- MUST preserve source attribution when a source URL is supplied. Do not bypass paywalls, authentication or access controls; users are responsible for having rights to content they import.
- MUST handle invalid URL, denied access, authentication required, no readable content, timeout, missing page, unsupported content, size limits and rate limits. Use generic truthful errors when cause is unknown.
- SHOULD use native fetch, Mozilla Readability and JSDOM, with sanitization. No paid scraping API, browser automation or AI extraction required for V1.
- Acceptance: successful URL import and failed URL import followed by rich paste both lead to valid downloadable books; manual text never needs to be uploaded for creation.

### R-08 — Shared workspace and export

- MUST reuse the current book across applicable reader, editor, creator, preview and converter modes without requiring repeated upload.
- MUST provide book title, mode navigation, context-appropriate undo/reset and export actions; chapter navigation and settings panels should be available where useful.
- MUST distinguish active edits from the original and warn before discarding unsaved work. Local persistence of drafts is optional if clearly communicated.
- MUST export a new file with correct extension and meaningful filename; never overwrite original input.
- MUST validate generated structure, report failures clearly and release temporary browser resources when no longer needed.
- MUST keep workspace free of advertising, including third-party advertising scripts.

## 5. Design and accessibility requirements

The design direction is a distinctive literary workshop / reading desk, not a generic SaaS landing page. Use an editorial, asymmetric layout, restrained borders, compact numbered tool catalogue, book-inspired details and a collapsible dark forest sidebar. Homepage should prioritize universal upload, article/text creation and sample reader. Secondary space may accommodate support or future sponsors without disrupting tools.

Proposed visual baseline: forest ink #25372D, paper #F2EFE5, parchment #FBF9F1, book cloth #9C5E48, antique gold #C6BE99, primary #345342, slate #526A78. Literary serif headings, readable serif book text and clear sans-serif UI; exact fonts and contrast-tested tokens to be finalized in DESIGN.md.

- MUST use semantic design tokens so themes can expand later. V1 includes default literary appearance, dark application appearance and independent light/sepia/dark reader settings.
- MUST keep app theme, reading appearance, device simulation and exported book styling independent.
- MUST support keyboard navigation, visible focus, labeled controls, accessible dialogs, readable contrast and responsive layouts. Target WCAG 2.2 AA for core interface; verify rather than claim compliance without testing.
- MUST show processing-location information at the point of use: local processing, server-assisted processing or upload required, as applicable.
- LATER: named mood palettes (Old Library, Midnight Study, Autumn Letters, Coastal Morning, Minimalist, Lavender Hours are concepts), custom palettes, per-book and scheduled themes.

## 6. Privacy, security and reliability

- Browser-first is a preference, not an absolute restriction. Use backend processing when it materially improves feasibility or reliability. Explicitly disclose what leaves the device and why before it happens.
- Local operations MUST NOT upload book bytes or pasted text. Do not claim zero network activity merely because processing is local; disclose analytics and other network services accurately.
- No mandatory registration, cloud book storage or synchronization in V1. Store preferences/progress locally; provide clear local-data controls.
- Treat EPUB archives, XHTML, pasted HTML, remote pages and images as untrusted. Enforce archive entry/path validation, decompressed-size and entry-count limits, safe rendering isolation, sanitization, safe resource resolution and memory/time limits. Reject unsupported encrypted/DRM content; no DRM removal.
- Article fetches MUST protect against SSRF: HTTP(S) only, block private/reserved destinations, validate DNS and redirects, defend against rebinding, bound response sizes/timeouts, rate limit and prevent arbitrary proxy behavior. Do not execute remote scripts.
- If uploads are introduced, define file size, retention, deletion and access policies before enabling them; delete temporary files after processing or expiry. Never log file content or sensitive URLs.
- Validate external inputs at trust boundaries, use HTTPS, separate environment secrets, restrict CORS, apply request limits and safe error responses. Do not expose stack traces.
- Provide privacy policy and terms before launch. Assess consent obligations for analytics and future advertising.
- Exact size, time and concurrency limits must be selected during implementation using representative mobile/browser and backend tests; expose meaningful limits in UI.
- Maintain structured logs, health checks, error monitoring, production smoke checks and a documented recovery path. Back up persistent production data and verify restore capability.

## 7. Analytics, feedback and monetization (R-09, R-10)

Analytics MUST be integrated from the first functional development slices and active at public launch. Prefer PostHog for product analytics and error tracking, subject to plan and privacy review. Keep local and CI test events separate from production. Disable session recordings and unrestricted autocapture; scrub error reports and request logs.

Track tool entry, operation started/completed/failed, processing location, format, duration, coarse error code, export/download initiation, returning usage where permitted and support CTA clicks. Track article import started/succeeded/failed, manual paste, fallback used and EPUB/KEPUB export. Never send filenames, book titles, content, annotations, article URLs or private reading history. Distinguish successful generation from download initiation; do not claim confirmed device saves without evidence.

Provide a simple feedback mechanism with optional contact email, validation, abuse prevention and appropriate retention. Public aggregate statistics are planned when meaningful usage exists: monthly visitors, successful operations, articles saved and local-processing proportion, with defined measurement periods and honest methodology. Do not fabricate counters or expose raw analytics; avoid misleading unique-book counts when measuring operations. A public /stats or /impact page and sponsor inquiry page can follow audience growth.

Monetization order is fixed: (1) Buy Me a Coffee from launch, or an equivalent only if payout eligibility requires an approved change; (2) curated sponsorships when audience exists; (3) Google AdSense only as a last resort. Verify India payout availability before launch. No subscriptions, payment backend or ad network integration in V1. Support CTA should be unobtrusive, e.g. sidebar and discovery pages.

Reserve flexible placement in discovery/catalogue/guide pages and outside utility working areas; collapse unused placements. Future sponsors must be labeled, relevant and clearly separated from editorial content. No ads in reader/editor/creator/device preview, near download controls, in dropzones or global navigation; no popups, interstitials or automatic ad placement. Future programmatic ads require explicit review of privacy, consent, layout and script isolation.

SEO MUST include individual static/indexable utility pages, descriptive metadata, canonical URLs, sitemap, robots configuration and useful explanatory content. Example routes: /epub-reader, /kepub-reader, /epub-to-kepub, /article-to-epub, /text-to-epub, /edit-epub-metadata, /change-epub-cover, /manage-epub-chapters, /ebook-preview. Final routes may change before launch.

## 8. Technical baseline (proposed where noted)

Use TypeScript in strict mode across frontend, backend and shared code. Choose classes only when they improve state encapsulation, dependency management or clarity; functions and composition are equally valid. No mandatory OOP convention, generic base classes or speculative abstraction. Separate validation, business logic, HTTP handling and error handling by responsibility, not necessarily by class.

| Area | Preferred baseline |
|---|---|
| Frontend | Next.js, React, Tailwind, static export if feasible |
| Backend | Node.js, Express, Zod validation, structured logging (Pino) |
| Repository | pnpm monorepo; apps/web, apps/api, shared packages as needed |
| Core book logic | Reusable epub-core package, isolated from UI |
| Renderer | Evaluate EPUB.js and Foliate.js before selecting |
| Archive/XML | JSZip, DOMParser/XMLSerializer or suitable XML parser; verify ZIP safety |
| Sanitization | DOMPurify or suitable context-specific sanitizer |
| KEPUB | Kepubify WASM preferred; native backend alternative |
| Creation | Tiptap, shared EPUB generator, Canvas for covers |
| Article extraction | Mozilla Readability, JSDOM, native fetch |
| Storage | IndexedDB/localStorage for local state; PostgreSQL + Prisma for server data |
| Testing | Vitest, Playwright, EPUBCheck in CI |
| Deployment | GitHub Actions, Docker for backend, managed hosting |
| Observability | PostHog and structured logs; separate error service only if needed |

Keep backend a modular monolith with feature-oriented modules. Use typed shared contracts, validated environment configuration and consistent API success/error responses with appropriate HTTP statuses. Central error handling must map known validation/domain errors and unexpected exceptions safely. Avoid unnecessary dependencies and empty architectural layers.

PostgreSQL is the selected relational database direction; Neon is preferred hosting pending verification. Keep local databases and credentials separate from production. Initial server persistence is limited to feedback and, when needed, aggregate public statistics. Do not store books or duplicate raw analytics. Database may be provisioned when first persistent feature requires it. Version-control migrations and use backward-compatible schema changes.

## 9. Environments, deployment and cost (R-11)

Use only local and production environments. Develop, debug, test and manually verify locally with synthetic or licensed fixtures. Keep configuration and secrets separate. Prefer local services and add hosted services only for immediate needs. Provision no paid infrastructure during development. Provision production only when V1 is ready for launch.

Keep `main` stable as the only permanent branch. Use short-lived `feature/*` as appropriate and `fix/*` for fixes, starting from and merging back into `main`. Run automated tests, manually verify functionality on the local build, then check lint, formatting, types and builds before merging. Protect `main` and require passing checks.

Initially use one GitHub Actions workflow, `ci.yml`, for lint, type checks, automated tests and builds. No preview deployments, intermediate environments, promotion pipelines or automated rollback. During launch preparation, add a manually triggered production workflow. Deploy only the exact tested `main` SHA explicitly approved by the owner. Pin source, dependencies and runtime for rebuilds. Verify production after deployment and document manual recovery and database compatibility.

Cloudflare Pages, Render and Neon remain candidates for static web hosting, the Node API and PostgreSQL. Before committing, verify commercial terms, actual charges, quotas, WASM limits, memory, cold starts, backups and recovery. Consider simpler managed alternatives within budget. Set spending alerts or limits where available. Obtain approval before paid services. No paid AI, Redis, queues, object storage, paid auth, Kubernetes or self-hosted monitoring without demonstrated need and applicable scope approval.

## 10. Verification and launch gates

Before committing to uncertain dependencies, test both renderers with representative EPUB/KEPUB files, typography and viewport changes; test archive editing, chapter removal, generation and EPUBCheck; test Kepubify WASM and physical Kobo; test article extraction and rich clipboard paste across browsers; verify static deployment and WASM limits. Record findings and chosen alternatives. No feasibility test has yet been completed.

Maintain public-domain/synthetic fixtures for EPUB 2/3, KEPUB, illustrations, fonts, complex navigation, missing metadata, large and malformed archives. Include malicious HTML, unsafe URLs and archive-limit regression tests. Use unit tests for core logic, integration tests for backend and exports, Playwright for critical workflows, and EPUBCheck for generated supported fixtures. Verify desktop/mobile Chrome, Firefox and Safari as practical; document unsupported cases. Test physical Kobo; Kindle preview remains approximate unless separately verified.

V1 release MUST satisfy:

- [ ] All R-01–R-11 acceptance behaviors implemented or explicitly revised and approved.
- [ ] Reader, editing, preview, creation, article fallback and conversion work end-to-end locally using release builds.
- [ ] Generated supported fixtures pass validation; originals preserved; Kobo conversion physically verified.
- [ ] Privacy disclosures, local/server boundaries, security limits and failure states verified.
- [ ] Responsive interface and core keyboard/accessibility checks completed.
- [ ] Analytics events and error reporting verified without sensitive data; test events isolated from production.
- [ ] Feedback, donation CTA, privacy policy, terms and SEO pages ready.
- [ ] Production hosting, domain, HTTPS, secrets, backups, monitoring and budget verified.
- [ ] Exact owner-approved `main` SHA deployed; smoke checks and rollback procedure verified.

## 11. Deferred scope

No user accounts, cloud libraries, cross-device sync, social features, native apps, DRM removal, native Kindle conversion, AI covers, AI formatting, advanced document editing, PDF/DOCX/Markdown conversions, merge/split/compress utilities or public standalone validator in V1. Bookmarks, highlights, notes, multi-article collections, browser extension, advanced scraping and mood themes are later candidates. Internal validation is required even though a public validator tool is deferred.

BookPal is a separate future application under a compatible visual identity: book profiles, shared-book matching and text discussion/reading companionship. It may be developed and soft-launched independently without waiting for utility traction. Its authentication, matching, messaging, moderation, reporting, blocking and privacy requirements belong to a separate specification. Do not add its infrastructure to this V1.

## 12. Implementation order and contributor guidance

1. Engineering foundation: repository, local setup, local verification and CI; time-box to essentials.
2. Application shell and design tokens.
3. Core book engine feasibility and reader.
4. Device preview.
5. Metadata, cover and chapter editor.
6. KEPUB conversion and physical verification.
7. Shared rich-text creator and article extraction/manual fallback.
8. Launch preparation and production release.
9. Iterate using customer feedback and analytics.

For each feature, define acceptance criteria, implement the smallest complete vertical slice, follow the local verification sequence in §9 and merge after CI passes. Update relevant documentation when decisions change. Do not introduce new paid services, widen scope, or change privacy guarantees without approval. Optimize measured bottlenecks after launch, while meeting essential correctness and safety requirements now.

## 13. Open decisions

Domain and final brand assets; exact fonts and final design tokens; renderer choice; Kepubify browser feasibility; supported EPUB edge cases; rich clipboard/image compatibility; processing limits; provider plan eligibility and actual costs; donation payout eligibility; analytics configuration and retention; exact database schema and deployment configuration. These are not blockers to repository initialization. Resolve before the corresponding feature or release gate.

## 14. Companion documentation

- PRODUCT.md — audience, product strategy, positioning, feature journeys and monetization.
- DESIGN.md — visual system, responsive layouts, component behavior and accessibility.
- ARCHITECTURE.md — validated stack, module boundaries, data model, API contracts and security design.
- ENGINEERING.md — setup, coding conventions, Git, tests, release and rollback.
- ROADMAP.md — implementation tasks, dependencies, milestones and acceptance tracking.
- AGENTS.md — concise contributor instructions pointing Codex to this document and companion references.

Keep requirements authoritative for scope; companion documents elaborate implementation. Record approved changes here rather than allowing contradictory instructions to accumulate.
