# Fuzzy Yeti

Phase 01 adds a reading workshop, a tool catalogue and local book selection to the static Next.js frontend. The Express API exposes a health endpoint. Reading, editing, preview, conversion and creation remain planned.

## Try the workshop

Choose an EPUB or KEPUB, drop one onto the page or select the bundled short story _The Quiet Peak_ (original CC0 sample). The app checks the filename, EPUB signature and ZIP trailer. Full archive validation and reading follow in Phase 02. Try switching tools, replacing the selection and clearing it. The original stays on the device and reloading releases the selection.

Only the theme is saved locally. Settings clears it along with the selection and in-memory event counts. Feedback can be copied locally. No analytics or feedback service receives data.

## Local setup

Use Node 22.14.0 (`.node-version`) and pnpm 10.17.1 (`packageManager`). With Corepack available, run `corepack enable pnpm` if pnpm is missing.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the page](http://127.0.0.1:3000) and [API health](http://127.0.0.1:4000/health). Expect “Reading workshop” and a successful response with status `ok`. Both servers bind to loopback. Stop them with Ctrl+C. Node may report an experimental TypeScript stripping warning in development.

No secrets or hosted services are required. To override the API port, copy `.env.example` to `.env` at the repository root before starting development. Use a free port from 1 to 65535. Keep production data and credentials out of development, CI and frontend code.

## Verification

For Chromium checks, install the test browser once with `pnpm exec playwright install chromium --only-shell`. Run `pnpm build` followed by `pnpm test:e2e`. Playwright serves files from the static export through request interception. No development server is required.

Work on short-lived `feature/*` or `fix/*` branches from `main`. Run `pnpm test`, verify manually, then run `pnpm lint`, `pnpm format:check`, `pnpm typecheck` and `pnpm build`. Use `pnpm format` to apply formatting.

Serve `apps/web/out` with a local static server and check the heading. With the development servers stopped, run `pnpm --filter @fuzzy-yeti/api start` to check the compiled API. It reads PORT from the process environment. Check that /health returns 200 and an unknown route returns JSON with a request ID and status 404.

The single [CI workflow](.github/workflows/ci.yml) runs on pull requests to and pushes on `main`. Merge after green CI and local verification. Deployment is reserved for approved releases. See [Engineering](ENGINEERING.md).
