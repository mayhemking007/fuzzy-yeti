# Fuzzy Yeti — Engineering

Scope: REQUIREMENTS.md. Technical boundaries: ARCHITECTURE.md. Keep development simple and release repeatable.

## Local setup
Use a supported Node LTS and pnpm, pin versions and commit lockfile. Provide README setup instructions, `.env.example` without secrets and local Docker Compose for PostgreSQL when needed. See [README.md](README.md) for setup. Available commands include `pnpm install --frozen-lockfile`, `pnpm dev`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build`. Validate environment variables at startup; separate public configuration from secrets. No production credentials or customer data locally or in CI. Add `pnpm test:e2e` with the first browser journey in Phase 01.

## Coding conventions
Strict TypeScript; validate external input; avoid unnecessary `any`. Functional React components and hooks. Prefer straightforward functions and composition, classes only when useful. Feature-oriented modules, small interfaces, descriptive names, clear separation of validation, HTTP, domain logic and error handling. Centralized safe error responses and structured logging. No mandatory OOP, generic base classes or speculative abstraction. Install dependencies only when needed; review license, maintenance and security. Keep formatting/lint consistent. Comments explain decisions, not obvious syntax.

## Git and environments
Develop, debug and verify locally. Production is the only hosted application environment and is provisioned at launch. Prefer local services. Do not create previews or pay for development infrastructure.

Keep `main` stable and protected as the only permanent branch. Start short-lived `feature/*` branches when appropriate and `fix/*` for bugs from current `main`. Use descriptive commits linked to requirements. Run relevant automated tests, manually verify locally, then check lint, formatting, types and builds. Record results and merge back into `main` after CI passes. A solo owner can review their own changes.

## Continuous integration
Use one GitHub Actions workflow, `ci.yml`, for pull requests targeting `main` and pushes to `main`. Install from the frozen lockfile, lint, typecheck, run automated tests and verify application builds. Add EPUBCheck for supported generated fixtures when the engine exists. CI needs no deployment secrets. Merging never deploys.

## Production release runbook (launch preparation onward)
1. Use the manually triggered [production workflow](.github/workflows/production.yml) only after the [launch checklist](LAUNCH.md) passes. Prevent overlapping deployments. Do not build promotion or automated rollback pipelines.
2. Select an exact `main` SHA with passing CI. Verify critical flows locally against its release builds. Record the owner's explicit approval of that SHA. Recheck and obtain fresh approval if the candidate changes.
3. Confirm production configuration, backups and migration compatibility. Deploy only the approved SHA. Pin source, lockfile and runtime for rebuilds. Record deployed revision and artifact digest.
4. Verify health, deployed SHA, sample reader, article API, export, feedback and telemetry. Monitor errors and document release notes.
5. On failure, stop rollout or manually restore a compatible known-good release from provider history when available. Plan a safe shutdown for a failed first release. Check schema compatibility before recovery and avoid blindly reversing migrations. Record the incident.

Use the same local checks, CI and approval process for fixes. Review all changes since the deployed revision before selecting a new release.

## Test strategy
Unit: parsing, metadata, chapter/reference logic, validation, sanitization, error mapping. Integration: archive export/reopen, API with mocked upstreams, DB migrations/feedback. E2E: sample/upload, reader controls, edit/export, conversion, text creation, URL success/failure/manual paste, responsive states and local privacy. Fixtures: public-domain/synthetic EPUB2/3/KEPUB, complex nav, fonts/images, missing metadata, malformed/large archives, malicious XHTML and unsafe URLs. Verify Chromium/Firefox/WebKit and real mobile where practical; physical Kobo test mandatory before compatibility claim. Test actual clipboard behavior, not just synthetic text. Verify no local book upload or sensitive telemetry via network inspection.

## Operations
Structured logs with request ID, safe error code and duration; scrub URLs, contents, filenames and personal data. Health checks, uptime and PostHog error tracking; separate test events. Disable session replay and unrestricted autocapture. Set usage alerts, request limits and retention. Back up persistent production data and verify restoration. Review provider terms and cost before provisioning. No Redis, queue, Kubernetes, paid AI or extra dashboards without demonstrated need.

## Definition of done
Acceptance criteria met; relevant tests pass; loading/error/empty states and responsive/accessibility behavior verified; processing disclosure accurate; security/privacy checked; telemetry allowlisted; docs updated; local manual verification and passing CI recorded. Do not mark a feature released until production verification succeeds. Track work in GitHub Issues/Projects if useful, not a separate project management system. Record unresolved risks and blockers rather than silently reducing scope.
