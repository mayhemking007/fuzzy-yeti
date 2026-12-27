# Fuzzy Yeti

Phase 04 adds local metadata, cover and chapter editing. The reader and device preview can open the edited copy in the same tab. Conversion and creation remain planned.

## Try the workshop

Drop an EPUB or KEPUB on the homepage and choose **Read now**. Alternatively, open either reader and choose **Read sample** for _The Quiet Peak_ (original CC0 short story). Use Contents for chapters, Aa for typography, appearances and reading mode, and the arrow keys or buttons to turn pages. Escape leaves distraction-free mode.

Reopen the same file to resume. The app keeps the original file in tab memory. It saves your theme, reading settings and positions keyed by a local file fingerprint in browser storage when available. Nothing syncs across devices. Workshop settings clears this data, the active selection and session event counts. Feedback can be copied locally. No analytics or feedback service receives data.

## Preview a book

Choose **Device preview** after selecting a book, use the device icon in the reader, or visit [Device preview](http://127.0.0.1:3000/ebook-preview/) and choose **Preview sample**. Switch families and models, rotate the viewport, or select **Cover** to check the book’s embedded JPEG or PNG. On smaller screens, tap the current model for orientation, contents and cover controls. **Display** opens the typography and grayscale controls.

Zoom percentages are relative to **Fit**. Zoom scales the picture. Changing viewport dimensions or typography reflows the book. The displayed dimensions are logical CSS pixels. These are approximate layouts. Device firmware, fonts, physical contrast, color and pagination may differ. Kindle preview does not convert the file.

Preview starts from the saved reading location if available. Its settings and subsequent position stay in memory with the active selection. **Read** returns to your saved reader preferences and position. Reloading or replacing the selection discards preview state. The sample now includes the workshop cover illustration, so positions saved for the old sample use a different fingerprint.

The reader supports a subset of DRM-free, reflowable EPUB 2, EPUB 3 and KEPUB with UTF-8 XHTML. Reading uses simplified styles, local PNG/JPEG images and an optional embedded WOFF2 face. Publisher CSS, external links and remote resources are disabled. Fixed-layout, encrypted or obfuscated resources and some non-standard archives are unsupported. Current ceilings are 32 MiB input, 2,000 entries, 12 MiB per entry, 96 MiB expanded and 500 spine documents. See [architecture](ARCHITECTURE.md) for additional limits.

## Edit and export a copy

Open [Edit metadata](http://127.0.0.1:3000/edit-epub-metadata/) and choose **Edit sample** or select a local book. Switch to **Change cover** or **Manage chapters** without reloading. The one-chapter sample supports renaming. Use a multi-chapter edition with a flat table of contents to try moving and removing chapters.

Edits stay in this tab. **Undo** reverses a change and **Reset** discards all edits. **Device preview** and **Read book** open the generated copy. **Export copy** prepares a new download. Check your downloads before leaving. Closing or reloading can lose work even when the browser suppresses its warning.

Cover replacement accepts a static JPEG or PNG up to 10 MiB, 25 megapixels and 8,192 pixels per side. Images over 8 megapixels are resized locally. Cover edits change the declared image. Separate illustrated pages and potentially shared artwork can remain in the archive. This tool does not redact book content.

## Local setup

Use Node 22.14.0 (`.node-version`) and pnpm 10.17.1 (`packageManager`). With Corepack available, run `corepack enable pnpm` if pnpm is missing.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the page](http://127.0.0.1:3000) and [API health](http://127.0.0.1:4000/health). Expect “Reading workshop” and a successful response with status `ok`. Both servers bind to loopback. Stop them with Ctrl+C. Node may report an experimental TypeScript stripping warning in development.

No secrets or hosted services are required. To override the API port, copy `.env.example` to `.env` at the repository root before starting development. Use a free port from 1 to 65535. Keep production data and credentials out of development, CI and frontend code.

## Verification

The synthetic books in `apps/web/tests/fixtures` cover EPUB 2 NCX, EPUB 3 nested navigation, Kobo-style spans, missing metadata, invalid markup, oversized content, encryption declarations and hostile content. Several contain an Inter font subset under the included OFL. The local Literata subset has its license in `apps/web/public`. Use only the isolated tests for deliberately malformed or hostile fixtures.

To repeat cross-browser checks, install Firefox and WebKit using `pnpm exec playwright install firefox webkit` in addition to Chromium, then run `pnpm exec playwright test apps/web/tests/browser --browser=all` after building.

The editor tests generate synthetic EPUB 2, EPUB 3 and Kobo-style books. Set `EPUBCHECK_JAR` to the extracted EPUBCheck 5.2.1 JAR path with Java 21 on PATH to validate the Chromium downloads locally. The single CI workflow sets this up automatically. Without the variable, local tests still verify the contents and reopen the downloads.

For Chromium checks, install the test browser once with `pnpm exec playwright install chromium --only-shell`. Run `pnpm build` followed by `pnpm test:e2e`. Playwright serves files from the static export through request interception. No development server is required.

Work on short-lived `feature/*` or `fix/*` branches from `main`. Run `pnpm test`, verify manually, then run `pnpm lint`, `pnpm format:check`, `pnpm typecheck` and `pnpm build`. Use `pnpm format` to apply formatting.

Serve `apps/web/out` with a local static server and check the heading. With the development servers stopped, run `pnpm --filter @fuzzy-yeti/api start` to check the compiled API. It reads PORT from the process environment. Check that /health returns 200 and an unknown route returns JSON with a request ID and status 404.

The single [CI workflow](.github/workflows/ci.yml) runs on pull requests to and pushes on `main`. Merge after green CI and local verification. Deployment is reserved for approved releases. See [Engineering](ENGINEERING.md).
