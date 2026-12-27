# Fuzzy Yeti

Phase 00 (R-11) provides a static Next.js page and a local Express health endpoint.

## Local setup

Use Node 22.14.0 (`.node-version`) and pnpm 10.17.1 (`packageManager`). With Corepack available, run `corepack enable pnpm` if pnpm is missing.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the page](http://127.0.0.1:3000) and [API health](http://127.0.0.1:4000/health). Expect “Fuzzy Yeti” and a successful response with status `ok`. Both servers bind to loopback. Stop them with Ctrl+C. Node may report an experimental TypeScript stripping warning in development.

No secrets or hosted services are required. To override the API port, copy `.env.example` to `.env` at the repository root before starting development. Use a free port from 1 to 65535. Keep production data and credentials out of development, CI and frontend code.

## Verification

Work on short-lived `feature/*` or `fix/*` branches from `main`. Run `pnpm test`, verify manually, then run `pnpm lint`, `pnpm format:check`, `pnpm typecheck` and `pnpm build`. Use `pnpm format` to apply formatting.

Serve `apps/web/out` with a local static server and check the heading. With the development servers stopped, run `pnpm --filter @fuzzy-yeti/api start` to check the compiled API. It reads PORT from the process environment. Check that /health returns 200 and an unknown route returns JSON with a request ID and status 404.

The single [CI workflow](.github/workflows/ci.yml) runs on pull requests to and pushes on `main`. Merge after green CI and local verification. Deployment is reserved for approved releases. See [Engineering](ENGINEERING.md).
