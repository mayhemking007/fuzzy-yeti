# Fuzzy Yeti

Phase 07 adds feedback, opt-in diagnostics, public guides and [release preparation](LAUNCH.md). Physical Kobo verification remains open.

## Try the workshop

Drop an EPUB or KEPUB on the homepage and choose **Read now**. Alternatively, open either reader and choose **Read sample** for _The Quiet Peak_ (original CC0 short story). Use Contents for chapters, Aa for typography, appearances and reading mode, and the arrow keys or buttons to turn pages. Escape leaves distraction-free mode.

Reopen the same file to resume. The app keeps the original file in tab memory. It saves your theme, reading settings and positions keyed by a local file fingerprint in browser storage when available. Nothing syncs across devices. Workshop settings clears this data, the active selection and session event counts. Feedback leaves the browser only on submission. External analytics are disabled in local builds.

## Create a book

Open [Text to EPUB](http://127.0.0.1:3000/text-to-epub/). Give the book a title, name your chapters and write or paste in the editor. Use the toolbar for headings, links, lists, quotations, code, tables and images. Add captions and alternative text below the page. Upload a cover or generate one from the current title and author. Regenerate it if those details change.

[Article to EPUB](http://127.0.0.1:3000/article-to-epub/) opens the same draft. Paste immediately, even without the API running. Alternatively, enter a public URL and choose **Import article**. Only import material you have the right to use. The API receives the URL and retrieves the page. It cannot sign in or execute page scripts. Failed imports keep the URL and existing work. Correct or clear an invalid source before export. A supplied source link is included in the book and its metadata.

Remote images remain pending until you confirm retrieval of their URLs. Replace missing images with a local JPEG or PNG, or explicitly omit them. Neither writing nor clipboard content is submitted for extraction. The editor keeps readable structure when the clipboard supplies HTML. Plain text, limited footnote fidelity and unavailable images are possible when copying from other applications.

**Preview** opens the generated EPUB. **Export EPUB** prepares a local download. **Convert to KEPUB** opens the same revision in the converter. Changing the draft invalidates older generated copies in the workspace. Export before reloading, clearing local data or closing the tab. The creator holds one in-memory draft across both routes.

## Preview a book

Choose **Device preview** after selecting a book, use the device icon in the reader, or visit [Device preview](http://127.0.0.1:3000/ebook-preview/) and choose **Preview sample**. Switch families and models, rotate the viewport, or select **Cover** to check the book’s embedded JPEG or PNG. On smaller screens, tap the current model for orientation, contents and cover controls. **Display** opens the typography and grayscale controls.

Zoom percentages are relative to **Fit**. Zoom scales the picture. Changing viewport dimensions or typography reflows the book. The displayed dimensions are logical CSS pixels. These are approximate layouts. Device firmware, fonts, physical contrast, color and pagination may differ. Kindle preview does not convert the file.

Preview starts from the saved reading location if available. Its settings and subsequent position stay in memory with the active selection. **Read** returns to your saved reader preferences and position. Reloading or replacing the selection discards preview state. The sample now includes the workshop cover illustration, so positions saved for the old sample use a different fingerprint.

The reader supports a subset of DRM-free, reflowable EPUB 2, EPUB 3 and KEPUB with UTF-8 XHTML. Reading uses simplified styles, local PNG/JPEG images and an optional embedded WOFF2 face. Publisher CSS, external links and remote resources are disabled. Fixed-layout, encrypted or obfuscated resources and some non-standard archives are unsupported. Current ceilings are 32 MiB input, 2,000 entries, 12 MiB per entry, 96 MiB expanded and 500 spine documents. See [architecture](ARCHITECTURE.md) for additional limits.

## Edit and export a copy

Open [Edit metadata](http://127.0.0.1:3000/edit-epub-metadata/) and choose **Edit sample** or select a local book. Switch to **Change cover** or **Manage chapters** without reloading. The one-chapter sample supports renaming. Use a multi-chapter edition with a flat table of contents to try moving and removing chapters.

Edits stay in this tab. **Undo** reverses a change and **Reset** discards all edits. **Device preview** and **Read book** open the generated copy. **Export copy** prepares a new download. Check your downloads before leaving. Closing or reloading can lose work even when the browser suppresses its warning.

Cover replacement accepts a static JPEG or PNG up to 10 MiB, 25 megapixels and 8,192 pixels per side. Images over 8 megapixels are resized locally. Cover edits change the declared image. Separate illustrated pages and potentially shared artwork can remain in the archive. This tool does not redact book content.

## Convert an EPUB

Open [EPUB to KEPUB](http://127.0.0.1:3000/epub-to-kepub/) and choose **Convert sample** or select a DRM-free EPUB. In the editor, **Convert to KEPUB** uses the current revision. Select **Convert to KEPUB** on the conversion screen to start the local worker. You can cancel and retry without losing the original or edits.

**Preview on Kobo** shows the generated file in an approximate Kobo viewport. **Download KEPUB** saves a separate `.kepub.epub` copy. Download before reloading or changing the draft. Downloading a conversion does not mark the EPUB draft as exported. Existing KEPUBs can go directly to the reader.

Books must meet the reader limits and have a complete local manifest and linked table of contents. Conversion loads [Kepubify](https://github.com/pgaskin/kepubify/tree/v5.1.0/js) from this app only when requested. No book upload or remote converter is used. Output is checked and reopened locally. Hardware compatibility is pending the checks below.

### Physical Kobo checklist

1. Run the Chromium conversion tests with `EPUBCHECK_JAR` set after building. Locate `Forest.kepub.epub` and `Pines.kepub.epub` under the Playwright output directory. Download the workshop sample as well.
2. Copy the files to a Kobo over USB, eject safely and wait for import. Record model, firmware, app commit and filenames.
3. Confirm library recognition, title and cover. Check the opening page for missing or clipped text. The sample starts with “Every morning”. Forest should start with Pine, Pines with Oak.
4. Check all contents links, images, chapter turns, font resizing and pagination. Close midway and reopen to verify progress. Record failures by fixture and keep the release gate open until verified.

## Local setup

Use Node 22.14.0 (`.node-version`) and pnpm 10.17.1 (`packageManager`). With Corepack available, run `corepack enable pnpm` if pnpm is missing.

```sh
pnpm install --frozen-lockfile
pnpm --filter @fuzzy-yeti/api db:generate
pnpm dev
```

Open [the page](http://127.0.0.1:3000) and [API health](http://127.0.0.1:4000/health). Expect “Reading workshop” and a successful response with status `ok`. Both servers bind to loopback. Stop them with Ctrl+C. Node may report an experimental TypeScript stripping warning in development.

For article import, run both local servers with `pnpm dev`. The browser defaults to the loopback API on port 4000. For other local origins, set `NEXT_PUBLIC_API_ORIGIN` in the web development environment and `WEB_ORIGIN` on the API to the exact frontend origin without a trailing slash. Restart after changing configuration. Static builds read the public API origin at build time.

No secrets or hosted services are required. To override the API port, copy `.env.example` to `.env` at the repository root before starting development. Use a free port from 1 to 65535. Keep production data and credentials out of development, CI and frontend code.

### Local feedback

Use an empty local PostgreSQL 17 database. Set `DATABASE_URL` in the API process environment and run `pnpm --filter @fuzzy-yeti/api db:migrate` before starting the API. Prisma CLI commands need the variable exported in the shell. The development server can also read it from the root `.env`. Stop a running API before regenerating Prisma on Windows if the query engine is locked. Without a database the other tools still work and submission reports a delivery problem.

The persistence test requires `FEEDBACK_DB_TEST=1` and a migrated, disposable database named `fy_test` on loopback. It exercises expiry, so never use a shared database. Run `pnpm test` with both variables set. CI starts its own PostgreSQL service.

## Verification

The synthetic books in `apps/web/tests/fixtures` cover EPUB 2 NCX, EPUB 3 nested navigation, Kobo-style spans, missing metadata, invalid markup, oversized content, encryption declarations and hostile content. Several contain an Inter font subset under the included OFL. The local Literata subset has its license in `apps/web/public`. Use only the isolated tests for deliberately malformed or hostile fixtures.

To repeat cross-browser checks, install Firefox and WebKit using `pnpm exec playwright install firefox webkit` in addition to Chromium, then run `pnpm exec playwright test apps/web/tests/browser --browser=all` after building.

The creation, editor and conversion tests generate synthetic EPUB 2, EPUB 3 and Kobo-style books. Set `EPUBCHECK_JAR` to the extracted EPUBCheck 5.2.1 JAR path with Java 21 on PATH to validate the Chromium downloads locally. The single CI workflow sets this up automatically. Without the variable, local tests still verify the contents and reopen the downloads.

For Chromium checks, install the test browser once with `pnpm exec playwright install chromium --only-shell`. Run `pnpm build` followed by `pnpm test:e2e`. Playwright serves files from the static export through request interception. No development server is required.

Work on short-lived `feature/*` or `fix/*` branches from `main`. Run `pnpm test`, verify manually, then run `pnpm lint`, `pnpm format:check`, `pnpm typecheck` and `pnpm build`. Use `pnpm format` to apply formatting.

Serve `apps/web/out` with a local static server and check the heading. With the development servers stopped, run `pnpm --filter @fuzzy-yeti/api start` to check the compiled API. It reads PORT from the process environment. Check that /health returns 200 and an unknown route returns JSON with a request ID and status 404.

The single [CI workflow](.github/workflows/ci.yml) runs on pull requests to and pushes on `main`. Merge after green CI and local verification. Deployment is reserved for approved releases. See [Engineering](ENGINEERING.md).
