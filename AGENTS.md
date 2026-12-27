# Fuzzy Yeti — Instructions for coding agents

Read [REQUIREMENTS.md](REQUIREMENTS.md) first. It is authoritative for product scope. Consult [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md), [ARCHITECTURE.md](ARCHITECTURE.md), [ENGINEERING.md](ENGINEERING.md) and [ROADMAP.md](ROADMAP.md) for the relevant task. If they conflict, surface the conflict and ask for approval before changing requirements.

## Working rules
- Inspect the repository and existing conventions before editing. Implement the smallest complete vertical slice for the requested requirement; do not scaffold unrelated future features.
- Use strict TypeScript. Prefer simple functions/composition; use classes only when justified. Separate validation, business logic, HTTP and error handling. Do not force a paradigm or introduce generic layers without need.
- Browser-first processing, transparent server assistance. Never silently upload books or pasted text. Never bypass paywalls or DRM. Treat archives, HTML, URLs and images as untrusted; enforce limits, safe rendering and SSRF protections.
- Preserve original files, meaningful formatting and active workspace state. Article manual rich paste is a first-class path, not merely an error fallback. Do not claim exact device emulation.
- No accounts, cloud book storage, ad scripts in workspace, paid AI, Redis, queues or speculative infrastructure in V1. Ask before adding paid services or changing privacy guarantees.
- Follow literary design tokens, responsive and accessible controls, independent app/reader/device appearance. Do not substitute a generic marketing landing page.
- Explicit privacy-safe telemetry only; no content, titles, filenames, article URLs or session recordings. Never commit secrets or use production customer data in tests.
- Add relevant tests and fixtures, run available lint/typecheck/test/build commands, report actual results and failures. Do not claim tests, deployments or physical Kobo verification that did not happen.
- Use local development and production only. Keep `main` stable. Start short-lived `feature/*` and `fix/*` branches from `main` and merge back after automated tests, manual local verification, lint, formatting, type checks, build and CI.
- Keep a single CI workflow during development. Skip hosted previews and intermediate environments. Prefer local services and provision no paid infrastructure during development.
- Add deployment automation during launch preparation only. Never deploy without explicit owner approval of the tested `main` SHA. Keep docs current and record feasibility findings rather than silently changing scope.

## Before finishing a task
Summarize changed files, requirement IDs, behavior, tests actually run, limitations and next steps. Mark roadmap items complete only with evidence. If blocked, explain what is missing and propose the smallest safe resolution. Proposed libraries/providers are not validated choices until the relevant feasibility gate passes.
