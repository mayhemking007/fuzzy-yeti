# Fuzzy Yeti

**A digital reading workshop for EPUB and KEPUB books.**

Read a book, fix its cover or chapter order, and prepare a copy for Kobo. You can also turn an article or your own writing into an ebook. Fuzzy Yeti works in your browser, keeps the original file intact, and requires no account.

## Try the workshop

Open [Fuzzy Yeti](https://fuzzyyeti.site) in your browser. The public site runs the last approved release. Changes merged into `main` can be newer.

Open **EPUB Reader** and choose **Read sample** to start _The Quiet Peak_, a short story included with Fuzzy Yeti. Use the arrow keys to turn pages and **Aa** to adjust the type, spacing, and reading mode.

Use the theme button to cycle through Paper, Sepia, and Dark. Under **Aa**, choose a Paper, Seamless, or Framed layout and adjust the reading width. Drag the progress slider to move through the book. Fullscreen keeps the theme and navigation controls within reach. Press **Escape** to return.

Switch to **Device Preview** to see how the passage reflows on a smaller screen. Hide either side panel for more room, or zoom in without changing the simulated viewport. Choose **Read** to continue from the passage you reached in the preview. Page numbers can change with the layout. The reader and preview keep separate display settings.

To work on your own book, drop a DRM-free EPUB or KEPUB onto the reading desk. The selected book follows you between tools. Use the Workshop link to return home. Select the cover to inspect it or use the Read, Edit and Convert actions available for your file.

Sidebar links open each tool’s start page. Use its resume action to reopen your work. Browser Back and Forward follow the steps you visited in this tab. In Article to EPUB, choose **Continue editing** to resume your draft or **Start new article** to replace it. You’ll be asked before unsaved changes are discarded.

Choose **Open Sample** on Home to try the reader without replacing your book. Return to Home to pick up where you left off. If you edited the sample, choose **Resume sample** to continue or **Discard sample edits** to start fresh. Sample edits and sample reading progress are temporary.

Use **Ctrl K** on Windows or Linux and **⌘ K** on macOS to find a tool or page. Search for “Kobo”, “author”, or “write”. The last ten searches you use to open a tool or page stay in this browser. Remove them in the search panel or clear them in Settings.

## Nine tools, one workspace

| Tool                 | What you can do                                                               |
| -------------------- | ----------------------------------------------------------------------------- |
| EPUB Reader          | Navigate by chapter, adjust typography, and resume when you reopen a book.    |
| KEPUB Reader         | Read a Kobo edition directly in your browser.                                 |
| Device Preview       | Compare screen sizes, orientation, grayscale, and cover appearance.           |
| Edit Book Metadata   | Correct the title, author, language, and description.                         |
| Change Book Cover    | Preview, download, generate, replace or remove a cover.                       |
| Manage Book Chapters | Rename chapters and reorder or remove them where the book’s structure allows. |
| Article to EPUB      | Paste formatted content or import a public article by URL.                    |
| Create New EPUB      | Write chapters, add images and tables, and generate a cover.                  |
| EPUB to KEPUB        | Convert an EPUB locally and download a separate `.kepub.epub` file.           |

## Turn an article into a book

1. Open **Article to EPUB**. Paste formatted text directly, or enter a public URL and select **Import article**.
2. Review the headings, links, and images. You can fetch remote images individually, replace them with local files, or leave them out.
3. Set the title and author. Upload a cover or choose one of four local templates. You can edit the cover text and turn off the Fuzzy Yeti imprint before applying it. Uploaded covers receive no imprint. Images above 8 megapixels are resized for export.
4. Select **Preview** to read the result, then **Export EPUB** to download it. For a Kobo copy, choose **Convert to KEPUB**.

**Save before you leave.** The two creation tools share one draft in the current tab. Download your work before reloading, closing the tab, or clearing local data. If you want both formats, download each separately.

## Privacy and storage

- **Books and drafts** stay on your device. Read Book and Device Preview open an in-memory snapshot in a separate tab. Later edits stay in the workshop. If the browser blocks new tabs, the view opens in place. Reading, editing, pasted text, preview, and conversion run locally.
- **Reading progress and preferences** are saved in browser storage when available. Reopen the same file in the same browser to resume. Use **Settings → Clear all Fuzzy Yeti local data** to remove saved state.
- **Article imports** send the requested URL to the API. Remote image retrieval requires confirmation. If a page needs a login or relies on scripts, paste material you have permission to use instead.
- **Contact and feedback** use Cloudflare Turnstile and Resend. Messages may be retained in the maker’s inbox.
- **Optional diagnostics** report tool usage, timing ranges, and error categories when enabled with your consent. They exclude book titles, filenames, article URLs, and content. Local builds keep external analytics off.

## Format support

The reader supports reflowable, DRM-free EPUB 2, EPUB 3, and KEPUB files with UTF-8 XHTML. It uses simplified styles and local resources. Fixed layouts, encrypted or obfuscated resources, and some nonstandard archives are unsupported.

| Limit                      | Maximum                                                   |
| -------------------------- | --------------------------------------------------------- |
| Book file                  | 32 MiB                                                    |
| Expanded archive           | 96 MiB                                                    |
| Archive entries            | 2,000                                                     |
| Individual entry           | 12 MiB                                                    |
| Documents in reading order | 500                                                       |
| Replacement cover          | JPEG or PNG, 10 MiB, 25 megapixels, 8,192 pixels per side |

Conversion uses [Kepubify](https://github.com/pgaskin/kepubify/tree/v5.1.0/js) in a browser worker. The book needs a complete local manifest and a linked table of contents. Device Previews approximate screen layouts. Fonts, pagination, and contrast can differ on physical readers. Check the exported copy on your device before replacing an existing edition.

## Run locally

Use Node.js 22.14.0 and pnpm 10.17.1. From the repository root, run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the [reading workshop](http://127.0.0.1:3000) or check [API health](http://127.0.0.1:4000/health). No hosted services are required. The browser tools work without a database.

### Support and contact links

The sidebar keeps Settings, Contact and Support available. Help & FAQ is in the footer and search. Support offers optional contributions, sharing, product feedback, collaboration and a personal hello. Searching for coffee opens Support.

To activate contributions, create a Buy Me a Coffee account and copy your public HTTPS profile URL. Set `NEXT_PUBLIC_BUY_ME_A_COFFEE_URL` in `apps/web/.env.local` for local development or as a GitHub production environment variable for the release build. Restart the development server or rebuild and redeploy the static site. Only single-profile paths on buymeacoffee.com or www.buymeacoffee.com are accepted. Missing, blank or invalid values hide the sidebar, Support and footer contribution links. No payment data is collected.

### Contact and feedback

Contact and Feedback open one adaptive Contact form. The API validates and rate-limits each request, verifies Cloudflare Turnstile and sends one plain-text message through Resend to a fixed maker inbox. Messages may remain with the provider and in the inbox. Keep drafts in tab memory only. Offer direct email and copy on failure.

Use **Contact** for a greeting or partnership enquiry and **Feedback** for product feedback, bugs and ideas. The old feedback route redirects to the corresponding category. Only partnership enquiries require a reply email. A successful submission means the provider accepted the request. Inbox delivery can still fail.

#### Local Turnstile verification

Use the [official Cloudflare test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) for local contact submissions. In the repository root `.env`, set `NODE_ENV=development` and `TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA`. In `apps/web/.env.local`, set `NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA`. Leave `WEB_ORIGIN` unset for the default local origins or set the exact browser origin including port. Restart `pnpm dev` after changes. The API dev script reads the root file. The web app reads its own environment. Existing shell variables take precedence over both files.

The API still calls Siteverify. Only explicit development or test mode accepts the published always-pass secret with the exact dummy token, a successful result, hostname `example.com` and no action. Test keys do not mock Resend. A manual successful submission with working mail credentials sends real email. Automated tests mock both providers.

Use the request ID to find the API log's `turnstile` diagnostic. A provider rejection with `timeout-or-duplicate` means the real token expired or was already used. Retry with a fresh widget challenge. Hostname and action mismatches, network failures and disabled test credentials are logged separately. Never paste credentials or tokens into logs.

#### Production configuration and verification

For a separate installation, use your own verified domain and mailbox. The examples below include Fuzzy Yeti’s contact address. Verify forwarding and delivery after configuration changes.

For the static release build set `RELEASE=true`. Use bare HTTPS origins for `NEXT_PUBLIC_SITE_ORIGIN` and `NEXT_PUBLIC_API_ORIGIN`. Supply the approved public `SITE_OPERATOR`, `SITE_JURISDICTION`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and US project `NEXT_PUBLIC_POSTHOG_KEY`. Only the public project key belongs in the bundle. Verify that measurement starts only after consent on the exact website origin and stops on withdrawal. Keep local and CI builds separate from production analytics.

Check that the widget key is nonempty and belongs to the approved hostname before releasing. A successful build and a healthy API alone do not establish that the contact form can deliver mail. Verify a real challenge and inbox receipt using a synthetic note during the approved release.

Use `NODE_ENV=production`, the exact HTTPS `WEB_ORIGIN` without a trailing slash, and a real matching site key and secret. The compiled API reads the hosting environment. Production rejects test credentials and requires the exact origin hostname and `contact` action. Set web variables before building and keep secrets on the API.

1. Copy the public settings in [.env.example](.env.example) into `apps/web/.env.local` or the web build environment. Set `NEXT_PUBLIC_CONTACT_EMAIL=hello@fuzzyyeti.site` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. Rebuild after changes. Without a widget key, the form still supports direct email and copying.
2. For incoming mail, verify the destination inbox in [Cloudflare Email Routing](https://developers.cloudflare.com/email-routing/get-started/enable-email-routing/). Review any existing mail service before changing root MX records. Add the routing MX and SPF TXT records shown by Cloudflare, avoid duplicate SPF policies, and route hello@fuzzyyeti.site to that verified inbox. Check forwarding from an independent mailbox.
3. For outbound mail, add a sending subdomain such as mail.fuzzyyeti.site to [Resend](https://resend.com/docs/guides/dns/cloudflare). Copy its exact DKIM TXT, return-path MX (including priority) and SPF TXT values into DNS at the displayed hosts. Leave root inbound MX with Cloudflare. Review DMARC alignment and verify DNS in Resend. Create a sending-only key restricted to that domain. Keep the free plan and review quotas, retention and bounce handling.
4. Create a managed [Turnstile widget](https://developers.cloudflare.com/turnstile/get-started/) restricted to the web hostname. Set the public site key above and keep the matching secret on the API. Confirm the contact action and hostname in [server verification](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/). Use separate local keys. CI mocks both providers and uses a public test site key for the build and browser tests.
5. Set **API only** values `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` (e.g. notifications@mail.fuzzyyeti.site), `CONTACT_TO_EMAIL` (private inbox), `TURNSTILE_SECRET_KEY` and exact `WEB_ORIGIN`. Never put these secrets or the private inbox in public build variables. Confirm the API starts and /health responds without credentials. Missing provider settings must fall back to email.
6. Keep `TRUST_ONE_PROXY=false` unless the only API ingress is one trusted proxy that sanitizes forwarding headers and blocks direct access. Verify with distinct clients and spoofed headers. The process limits each IP to `CONTACT_RATE_LIMIT` attempts (default 3) per 15 minutes, up to 1,000 active buckets. Restarts reset limits and multiple instances do not share counts.
7. Smoke-test all five categories with synthetic content after owner configuration. Check subject, Reply-To, spam folder, expired tokens, keyboard controls, copy and fallback. Direct email uses the visitor’s mail client. Copy long messages if that client truncates links. After an ambiguous timeout, retry the unchanged note in this tab to reuse its [Resend idempotency key](https://resend.com/docs/dashboard/emails/idempotency-keys) for up to 24 hours. Sending manually can duplicate a previous submission.

POST /api/v1/contact accepts a UUID v4 id, stable ISO timestamp, category, optional name (100), optional reply email (254), optional tool ID for product feedback, message (1–5,000), empty website honeypot and a fresh Turnstile token. The API rejects compressed bodies and JSON over 32 KiB. Provider responses determine quota availability. No automatic retries, storage or secondary provider.

The opt-in event names are contact_form_opened, contact_submitted, contact_failed, contact_email_clicked, contact_fallback_clicked and contact_message_copied. Never log request bodies, tokens, email addresses, message content or generated mail links. Avoid request capture in proxy logs.

**Existing installations** should inventory any legacy Feedback rows and backups, export only where authorized and review retention and deletion with the owner before retiring the old service. This version does not migrate or erase historical records.

The development API also reads the root `.env` file. See [the example configuration](.env.example). For custom ports, set `NEXT_PUBLIC_API_ORIGIN` for the web app and `WEB_ORIGIN` for the API to the corresponding exact origins without trailing slashes.

### Product analytics

On the configured site, visitors can allow or decline analytics in a non-blocking banner, or change their choice in **Settings → Privacy and local data → Product analytics**. Dismissing the banner with Escape or the close button defers it for this tab. There is no upload of earlier activity. Legacy page-only consent requires a fresh choice.

Either decision lasts 180 days without automatic renewal. Only acceptance creates a pseudonymous browser ID. A separate session ID changes after 30 minutes without a measured event. Tabs on the same origin share the decision and session when browser storage is available. With blocked storage an explicit choice can last only for the current page. Turning analytics off removes the IDs, remembers the rejection and stops future reporting. Clearing all local data forgets the decision as well. Previously received reports remain subject to the provider's retention policy.

Use the public US PostHog project token only. Disable IP capture, replay, autocapture and unnecessary enrichment in the project. Verify these settings after releases and configuration changes. The app sends allowlisted events directly, without a tracking SDK. Count distinct browser IDs for consenting browsers and use `analytics_session` for session breakdowns. A refresh can generate a page view without creating a new session. Browser IDs cannot measure unique people or total site traffic. Cloudflare Web Analytics is disabled pending a separate review. Leave automatic beacon injection off.

To verify the banner without contacting PostHog, build the web app with `NEXT_PUBLIC_SITE_ORIGIN=https://workshop.example.org` and `NEXT_PUBLIC_POSTHOG_KEY=phc_fixture` supplied to the build process only. Run `pnpm exec playwright test apps/web/tests/analytics`. The fixture serves that export locally under the synthetic origin and intercepts network requests. Rebuild with your normal local environment before running the standard browser suite.

## Workshop pages

The shell centres the workspace beside the sidebar. Use `editorial` for information pages, adding `journal` for introductions with divided sections. Use `focused` for a single form and `preferences` for Settings. Full-screen tools keep their own layout.

Add a question in [helpContent.ts](apps/web/src/helpContent.ts) with a unique ID, category, question and answer. Include optional keywords and a related tool or page ID. Help search runs in the browser. Add new updates at the top of [releases.ts](apps/web/src/releases.ts). Supply a title and description, then any relevant feature, improvement or fix lists and media. Leave version and ISO date unset until confirmed.

## Workshop artwork

The original transparent PNGs live in `apps/web/public/brand/primary`. The workshop uses smaller lossless WebP copies and transparent PNG favicons from `brand/optimized`. The optional publisher imprint uses the primary mark. The home illustration sits beside the introduction where space allows. File controls use upload icons. About, Help, Contact, Support and missing pages use decorative illustrations. Editors and exported chapters stay free of mascots.

## Project structure

| Directory                                | Responsibility                                                        |
| ---------------------------------------- | --------------------------------------------------------------------- |
| [apps/web](apps/web)                     | Next.js and React workshop, exported as a static site                 |
| [apps/api](apps/api)                     | Express API for article retrieval and verified contact email          |
| [packages/epub-core](packages/epub-core) | Shared TypeScript logic for inspecting, editing, and generating books |

## Testing

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium --only-shell
pnpm test:e2e
```

Playwright uses the static export in `apps/web/out`. No development server is needed. To include Firefox and WebKit, run the following after building.

```sh
pnpm exec playwright install firefox webkit
pnpm exec playwright test apps/web/tests/browser --browser=all
```

- **EPUB validation** — Put Java 21 on your path and set `EPUBCHECK_JAR` to the extracted EPUBCheck 5.2.1 JAR. Chromium tests then validate generated downloads.
- **Contact tests** mock Turnstile and Resend. For the complete browser suite set `NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA` for both the local build and Playwright.
- **Fixtures** — The [test collection](apps/web/tests/fixtures) includes intentionally malformed and hostile books. Use these only in isolated tests. Font licenses are included for [Inter](apps/web/tests/fixtures/Inter-LICENSE.txt) and [Literata](apps/web/public/Literata-LICENSE.txt).

### Local acceptance checks

The API allows four simultaneous retrievals per process, including at most two article imports. Overlapping requests beyond these limits return HTTP 429. The import deadline is 15 seconds. Confirm that manual paste and local book tools remain available when imports are busy or offline.

Use the bundled sample or synthetic fixtures. Verify the following before release.

- Open a sample, then repeat with a personal test book selected. Return home and check the upload and any edits. Cancel a replacement, replace the book and remove it. Reload and check that no book or draft is restored.
- Change reader layout, type and theme. Navigate with the keyboard, resize, enter and exit fullscreen and switch to Device Preview. Check the same passage, rotate the screen, zoom and reset preview settings independently.
- Paste a long formatted article and try a permitted public URL. Check the fallback after a failed import. Reorder chapters, cancel a deletion, edit metadata and return from preview. Try each cover template with long names, toggle the imprint and try uploaded artwork.
- Download EPUB and KEPUB copies. Reopen them, check the cover and chapter order, and compare the converted copy on a physical Kobo before claiming device compatibility.
- Check light and dark themes on desktop, tablet and phone. Test keyboard focus, dialog dismissal, search, footer navigation, feedback categories and the configured coffee profile. Verify that sharing copies only the home address.

Run the static-page tests with the same public contact and coffee environment values used for the build. They check the links without making payments or sending messages. With those variables unset the tests check the local fallbacks.

## Contributing

Create a `feature/*` or `fix/*` branch from an up-to-date `main`. Run the checks above, verify the affected workflow locally, and open a pull request against `main`. The [CI workflow](.github/workflows/ci.yml) runs on pull requests and pushes to `main`.

Production uses a separate [owner-triggered workflow](.github/workflows/production.yml). It requires the latest approved `main` SHA and successful push CI. It deploys the API to Render, checks health, publishes the static export to Cloudflare Pages and verifies the web revision.
