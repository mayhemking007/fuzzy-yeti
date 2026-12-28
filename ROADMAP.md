# Fuzzy Yeti — Roadmap

Track completion against recorded evidence. REQUIREMENTS.md defines mandatory scope. Phases describe sequencing, not deadlines.

## 00 — Foundation (R-11)
- [x] Initialize Git with stable `main`, a pnpm workspace, pinned runtime and lockfile, strict TypeScript, minimal Next.js static page and Express API.
- [x] Add validated local configuration, secret handling, safe logs and errors, `GET /health` and README setup instructions.
- [x] Add lint, formatting, type checks, automated tests and build scripts. Configure only `ci.yml` for checks against `main`.
- [x] Reproduce setup from a clean checkout and manually verify the exported page and API locally.
- [ ] Record a passing GitHub Actions run before merging.

Local evidence for `144a382` on Windows with Node 22.14.0 and pnpm 10.17.1: offline frozen install, lint, formatting, type checks, 10 tests and both builds passed in a clean clone. HTTP checks returned the exported heading, health 200 and JSON 404 with a request ID. No Git remote configured.

Gate: local setup, checks and builds are reproducible and CI passes. No deployment or hosted application infrastructure.

For Phases 00–07, follow the local verification and merge process in ENGINEERING.md. Keep all feature gates, including physical device verification where required.

## 01 — Application shell (R-01, R-08, R-09, R-10)
- [x] Semantic tokens, light/dark app, sidebar/drawer, homepage and tool routes.
- [x] Local file picker and drop zone, preliminary format checks, planned action chooser, sample selection and shared in-memory workspace state.
- [x] Processing disclosure, local feedback draft, accessible states and explicit analytics baseline with isolated local tests and Playwright browser checks.

Local evidence on `feature/application-shell`: frozen install, lint, formatting, type checks, 15 Vitest tests, both builds and 3 Chromium tests passed. Reviewed desktop and mobile layouts and dark selection state. The browser suite covers nine tool routes, keyboard drawer dismissal, selection continuity, error recovery and local request checks. Hosted CI is pending. Phase 02 owns archive validation and reading. Feedback delivery and external analytics remain pending.

Gate: desktop/mobile navigation and clear first action; no dead-end placeholder presented as working tool.

## 02 — Engine and reader (R-02)
- [x] Compare EPUB.js and Foliate.js using EPUB 2/3 and synthetic KEPUB fixtures and record the renderer decision.
- [x] Verify archive limits, resource isolation, parsing and safe rendering against local fixtures.
- [x] Implement TOC, chapter navigation, scroll/pagination, typography, reading appearances and distraction-free mode.
- [x] Persist progress/preferences locally and provide clear-data action.

Local evidence on `feature/engine-reader` for R-02 with R-01, R-08, R-09 and R-11 integration: 25 Vitest checks and 10 Playwright scenarios on each of Chromium, Firefox and WebKit. Tests include corrupt and hostile inputs, local image display, internal links, chapter jumps, reflow, reopening and data clearing. See ARCHITECTURE.md for feasibility findings and the supported subset. Hosted CI, physical device checks and broader real-book compatibility remain unverified.

Gate: representative books open and resume without upload; hostile fixtures cannot execute scripts or make unsolicited requests.

## 03 — Device preview (R-03)
- [x] Kobo, Kindle, mobile, tablet, desktop presets; grayscale and cover preview.
- [x] Reuse reader, preserve state, label approximate rendering and independent settings.
- [x] Reopen actual Phase 04 editor output in preview.
- [x] Reopen the converted Phase 05 file in preview and reader.
- [x] Reopen Phase 06 generated books in preview and the reader.

Local evidence includes preview unit tests and all 42 browser checks across Chromium, Firefox and WebKit. Physical devices remain unverified.

Gate: preset switching works and actual output can be reopened; no exact emulator claim.

## 04 — Book editing (R-04, R-08)
- [x] Metadata, cover replace/remove, chapter rename/remove/reorder.
- [x] Consistent manifest/spine/nav updates, shared asset preservation, undo/reset and unsaved-work warning.
- [x] Export new file, validate via EPUBCheck and reopen fixtures.

Local evidence on `feature/book-editor` includes 31 Vitest checks and 20 Playwright scenarios in each of Chromium, Firefox and WebKit. EPUBCheck 5.2.1 reported no errors or warnings for edited EPUB 2, EPUB 3 and Kobo-style fixtures or the additional resized PNG sample. Local Chromium checks included dragging chapters, resizing a 9-megapixel cover and reviewing desktop and mobile layouts. See ARCHITECTURE.md for supported mappings. Hosted CI and physical devices remain unverified.

Gate: supported edits survive export; originals unchanged; unsupported mappings fail safely.

## 05 — Conversion (R-05)
- [x] Test Kepubify WASM, worker memory and static asset limits; record decision.
- [x] Implement local conversion, preview and download. No native backend needed.
- [ ] Verify output on physical Kobo using the [hardware checklist](README.md#physical-kobo-checklist).

Local evidence on `feature/epub-to-kepub` includes 35 Vitest checks and 24 scenarios each on Chromium, Firefox and WebKit. EPUBCheck 5.2.1 reported zero errors and warnings on the EPUB 2 conversion, edited EPUB 3 conversion and converted sample. The local development server also converted and previewed the sample. See ARCHITECTURE.md for resource measurements, validation findings and limitations. Hosted CI and physical Kobo behavior are unverified.

Gate: representative output works on Kobo and failure recovery is clear.

## 06 — Creation and article conversion (R-06, R-07)
- [x] Shared Tiptap editor, semantic rich clipboard paste, chapters, TOC, covers and EPUB generator.
- [x] Test clipboard HTML/images across browsers; embed images or explain missing assets and offer replacement.
- [x] Safe public URL retrieval, Readability/JSDOM extraction, structured error mapping and SSRF regression tests.
- [x] Side-by-side URL/paste workflow, retain URL on failure, preserve existing edits, source attribution and local export.
- [x] Verify EPUB/KEPUB output, preview and analytics for import/fallback/export.

Local evidence on `feature/book-creation` includes 63 Vitest checks and 31 Playwright scenarios each on Chromium, Firefox and WebKit. EPUBCheck 5.2.1 reported no warnings or errors on ten Chromium downloads, including five from the new creation paths. Verified live extraction of IANA’s public Example Domains page through the local API and opened the generated draft in preview. Browser tests cover offline rich paste, failed import followed by paste, replacement confirmation, consent before image retrieval, local image bytes, undo/redo, unsaved draft protection and invalidation of stale output. Session counters use the existing local allowlist. WebKit returned plain text during the native keyboard test. See ARCHITECTURE.md for clipboard and processing limits. Hosted CI, Word and Google Docs interoperability and physical devices remain unverified.

Gate: manual paste works independently and after failed extraction; both paths produce valid offline-readable books.

## 07 — Launch preparation (R-09–R-11)
- [x] Complete feedback persistence, retention, abuse protection and telemetry privacy checks.
- [x] Verify provider support for India and implement a configurable support CTA without ads.
- [ ] Confirm the owner's payout account and profile.
- [x] Implement metadata, canonicals, sitemap, robots, help, privacy and terms templates.
- [ ] Approve final operator details, terms, disclosures and retention settings.
- [x] Run three browser engines, mobile viewport checks, axe, security tests and generate dependency notices.
- [ ] Confirm physical-device behavior, performance budgets and final license review.
- [x] Compare hosting prices and limits, validate static assets and rehearse local backup and restore.
- [ ] Confirm commercial eligibility, memory headroom and budget.
- [x] Validate native Node packaging locally, prepare manual release automation and recovery instructions.
- [ ] Select domain and production configuration.
- [ ] Verify the candidate `main` SHA locally using release builds and confirm CI passes.
Local evidence on `feature/launch-preparation` is in [LAUNCH.md](LAUNCH.md). Hosted CI and main verification remain pending. No release has been deployed.

Gate: all pre-deployment requirements are met or explicitly revised by the owner. Live infrastructure and post-deployment checks belong to Phase 08.

## 08 — Public V1
- [ ] Provision production only now, configure DNS/HTTPS, independent secrets/data, budget alerts and monitoring.
- [ ] Verify production configuration, backup and restore, budget and recovery readiness. Obtain explicit owner approval for the exact tested `main` SHA and manually deploy it.
- [ ] Smoke test production, verify telemetry, rollback readiness and release notes.
- [ ] Share with initial readers and collect feedback.
Gate: all REQUIREMENTS.md release gates satisfied or explicitly revised by the owner, public service working, known limitations documented.

## 09 — Iterate
Review real usage and feedback, fix reliability issues, improve discovery and prioritize measured needs. Public aggregate stats when meaningful; curated sponsors before any AdSense consideration. Later candidates: mood themes, notes/highlights/bookmarks, multi-article collections, additional ebook utilities. BookPal remains separate and can proceed independently. Do not treat later candidates as committed V1 tasks.

## Tracking
For each issue record requirement ID, acceptance criteria, dependencies, local verification, CI evidence, tested SHA and status (backlog/ready/in progress/review/verified/released). Keep open decisions in ARCHITECTURE.md and approved scope changes in REQUIREMENTS.md. Avoid speculative infrastructure and premature optimization.

## Deferred delivery options
Reconsider UAT only if traffic, team size or release complexity warrants it. If adopted later, branch from `main` at that time and configure separate access, credentials and indexing restrictions. Reassess more advanced deployment automation only when justified.
