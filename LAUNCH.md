# Fuzzy Yeti release preparation

Phase 07 covers R-09, R-10 and R-11. The release gate remains open. No paid services, domain, public deployment or hosted data were created. Use only synthetic data locally. See [local setup](README.md#local-setup).

## Local evidence

- Node 22.14, pnpm 10.17.1, frozen install, Prisma 6.19.3 and PostgreSQL 17.6. Schema validation, migration deploy and repeat deploy succeeded. Compiled API responded to health, created feedback and rejected replay. A custom dump restored the marker in fy_restore.
- Formatting, lint, type checks, both builds and 66 Vitest tests passed with the database enabled. The browser suite passed 100 tests with two intentional skips for redundant axe runs. Chromium ran axe on the home, tools and information pages at desktop light and 360 px dark. Ten EPUBCheck reports had zero errors and warnings. This sampling cannot establish WCAG compliance.
- Three initial high advisories in deepmerge-ts, effect and parse5 were addressed by scoped overrides. Frozen install and production audit passed. On Windows regenerating an already loaded Prisma engine can fail with a locked file. Stop the development API before regeneration.
- A synthetic HTTPS build produced 16 canonical URLs and an export of 132 files with a largest asset of 1,190,586 bytes. Intercepted Chromium traffic verified consent and a scrubbed exception. The support page loaded about 501 KB of decoded scripts in that run. The local browser suite uses the default unconfigured export.
- The full suite preceded a homepage sample-cover preload and a change to omit internal packages from third-party notices. After those changes the launch and shell suites passed 16 tests with the same two intentional skips, and the builds, lint, formatting, types and all 66 unit and integration checks passed again. Lighthouse 12.8.2 mobile on the loopback release homepage initially scored 79 performance with 5.3 s LCP. A second run with the preload and gzip scored 94 performance, 100 accessibility, 100 SEO, 3.0 s LCP and 0.021 CLS. Both preload and delivery changed. The LCP target remains open. Recheck multiple cold loads on the chosen host and measure real interactions. No field INP measurement yet.
- Hosted CI, production credentials, provider operations and the release workflow remain unverified. Record the exact tested main SHA separately after merge.

## Decisions for the owner

- Select domain, exact web and API origins, legal operator, contact, applicable terms and jurisdiction. Review the privacy and terms pages against actual providers, log retention, transfer and consent obligations. The draft assumes a seven-day maximum backup lifetime.
- Confirm the creator's payout setup and profile. [Buy Me a Coffee lists India under Stripe Express](https://help.buymeacoffee.com/en/articles/6258038-supported-countries-for-payouts-on-buy-me-a-coffee). Individual onboarding, fees and payout verification remain open. Until configured the support page explains that contributions are closed.
- Approve hosting, monthly limit, processor terms, US PostHog region, event retention and opt-in wording. No ad network, payment processing or recording. Confirm rights to distribute all shipped assets, including transitive WASM components. Review generated notices against the production inventory with `pnpm licenses list --prod`.
- Connect the reviewed repository, protect main and production, disable provider auto-deploys and previews. Verify a green push CI run and local release checks for the same main commit. Record owner approval and hardware results. No physical Kobo, Safari device, live provider or field performance claims.

## Cost and suitability review

Indicative USD monthly rates before tax, domain, excess usage and payment charges. Check commercial eligibility for the actual account, current pricing and spending controls before committing. The workflow targets the following candidates. It does not provision anything.

| Candidate | Planning assumption and risk |
| --- | --- |
| [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) | Free static plan, direct upload, 20,000 files and 25 MiB per file. The browser downloads a static WASM asset. Confirm MIME, caching, security headers and commercial terms on the selected account. |
| [Render](https://render.com/pricing) | Entry paid compute around $7 for 512 MB. Free sleeping compute risks timeouts on article import. Four workers with 128 MiB old-space limits plus process overhead may exceed entry memory. Load-test, reduce concurrency or approve larger compute before launch. Include workspace, builds and egress charges. |
| [Neon](https://neon.com/pricing) | Free allowance of 100 CU-hours per project and limited recovery of up to six hours or 1 GB of changes. Scale-to-zero introduces cold starts. Launch compute at $0.106/CU-hour plus storage and history. Hourly cleanup can wake a sleeping database. Compare [Render Postgres](https://render.com/pricing) to consolidate providers if recovery and spend are acceptable. |
| [PostHog](https://posthog.com/pricing) | Allowances of one million analytics events and 100,000 exceptions per month. Disable paid overages or cap spend. Each explicit event counts separately. |
| [GitHub Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions) | Check repository visibility and private plan allowance. Budget for 2,000 included minutes on GitHub Free private repositories and enforce a spending limit. |

A planning example with entry API compute, 100 billed CU-hours and 1 GB at $0.35 totals $17.95 before the exclusions above. This is neither an approved budget nor a capacity guarantee. Re-price after the memory test. Alert at 50%, 80% and 100% where possible. Disable overages by default.

## Data and safety checks

- Feedback accepts a UUID v4 submission ID, category, message of 1–5,000 characters and optional email and tool. Validate before writing. Five attempts per minute per address per process, 1,000 concurrent client buckets, 32 KiB JSON, no compressed bodies. A duplicate ID returns 409 and never overwrites a record. Avoid sharing raw logs. Use restricted database access for review and deletion. Investigate RETENTION_FAILED immediately. Cleanup runs at startup and hourly for rows older than 90 days.
- Only set TRUST_ONE_PROXY=true behind exactly one trusted, sanitizing ingress that prevents direct connections. Verify spoofed forwarding headers cannot evade limits and unrelated clients are counted independently. Keep one API instance until abuse controls are re-evaluated.
- Check import URL validation, pinned public addresses, redirect checks, limits and isolated extraction with the article suite. Exercise malformed archives and sandboxed reader content. Browser checks intercept external requests. CSP script hashes cover the exported inline Next scripts. Preserve HTML bytes at the CDN. Verify the separate _headers file is honored and the converter worker can load its WASM. Review pnpm overrides on upgrades, including Prisma config and JSDOM parsing.
- Local builds omit canonical domains, block crawling and have no analytics transport. Production [capture](https://posthog.com/docs/api/capture) and [exceptions](https://posthog.com/docs/error-tracking/installation/manual) use allowlisted payloads and no referrer or cookies. Verify no requests before consent or after withdrawal. Inspect synthetic requests for private text, URL, title and filename leakage. A repeat visit means a page load with a previously saved opt-in, including reloads. Count successful operations separately from download clicks. Never infer completed device saves. Use consented operation starts as the weekly denominator and report cancellation separately.
- Review keyboard focus, zoom and contrast in both themes. Run the three browser engines with Java and EPUBCheck configured. Verify actual mobile, clipboard sources and Kobo separately. Measure representative cold mobile loads and reader interaction before sign-off. Targets are LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1 and Lighthouse accessibility and SEO ≥95. Local unthrottled smoke readings do not establish these targets.

## Backup and recovery

Use a least-privileged runtime role and a separate migration role. Enforce TLS, access logs and restricted encrypted storage. Before schema changes take an independent custom-format backup from a direct connection. Schedule daily backups with expiry within seven days. Agree acceptable data loss and recovery time with the owner. Confirm provider history limits match the privacy notice.

```sh
# Provide connection settings via protected PG* variables and a password file.
pg_dump -Fc -d fy_test -f backup.dump
createdb fy_restore
pg_restore --exit-on-error --no-owner --no-acl -d fy_restore backup.dump
psql -d fy_restore -c 'SELECT count(*) FROM "Feedback";'
```

The local rehearsal restored a synthetic marker into a distinct PostgreSQL 17 database. For live recovery, pause writes, preserve the current database, restore to an isolated restricted target and verify schema, counts and deletion obligations before cutover. Reapply expired and previously requested deletions. Keep customer data out of local development. Validate feedback and check cleanup before resuming. Rotate credentials on exposure.

## Manual production release, Phase 08 only

1. Complete all owner decisions above. Disable automatic deploys. Configure a Cloudflare [direct upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) project with production branch main. Configure Render from the same repository and main with [specific-commit deployments](https://render.com/docs/deploys). Pin Node from .node-version and pnpm from packageManager. Use native Node packaging, no Docker requirement. Build from repository root with dev dependencies available.
   ```sh
   pnpm install --frozen-lockfile
   pnpm --filter @fuzzy-yeti/api db:generate
   pnpm --filter @fuzzy-yeti/api build
   ```
   Set the pre-deploy command to `pnpm --filter @fuzzy-yeti/api db:migrate` using migration credentials after backup verification. Start with `pnpm --filter @fuzzy-yeti/api start`. Set NODE_ENV=production, PORT, WEB_ORIGIN and DATABASE_URL privately on the API. Health path is /health. Check database connectivity separately.
2. Set repository RELEASE_OWNER to the authorized GitHub username. Restrict the production environment to main and configure owner review. Set variables SITE_OPERATOR, SITE_CONTACT, SITE_JURISDICTION, NEXT_PUBLIC_SITE_ORIGIN, NEXT_PUBLIC_API_ORIGIN, NEXT_PUBLIC_COFFEE_URL, NEXT_PUBLIC_POSTHOG_KEY, RENDER_SERVICE_ID, CLOUDFLARE_ACCOUNT_ID and PAGES_PROJECT. Use HTTPS bare origins with no trailing slash. Public project key only. Store RENDER_API_KEY and CLOUDFLARE_API_TOKEN as least-privilege environment secrets. Review the pinned deploy CLI and service API responses before first use.
3. Verify the exact clean main revision locally with the single CI suite, then rebuild with the approved public settings and RELEASE=true. Check canonical pages, sitemap, robots, legal copy, card, opt-in and support destination. Record the configuration, SHA and CI result. After explicit approval of this SHA, the owner can manually dispatch production.yml from main with the full SHA. Changing the candidate requires fresh verification and approval.
4. Record artifact digest and deploy IDs. Check revision.txt, API commit, health, HTTPS, CORS, headers, sample reading, article import and paste, export, conversion, feedback, consent and monitoring. Record release notes and watch errors, resource usage and cost.
5. On failure stop rollout. If the API is already live, assess compatibility with the existing web bundle. Manually restore a known-good compatible pair from provider history with owner authorization. Preserve additive migrations unless a separately reviewed database recovery is necessary. For first deployment disable public access and writes, preserve backups and investigate. Document the incident before retrying.
