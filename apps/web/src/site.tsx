import { SettingsPage } from "./settings";
import { Feedback } from "./feedback";
import Link from "next/link";
import { tools } from "./catalogue";
import { Support } from "./support";

const site = process.env.NEXT_PUBLIC_SITE_ORIGIN;
const operator = process.env.SITE_OPERATOR,
  contact = process.env.SITE_CONTACT;
const pages = {
  settings: [
    "Settings",
    "Manage your appearance, reading preferences and data.",
  ],
  feedback: [
    "Feedback",
    "Report a bug, suggest a feature or tell us about your experience.",
  ],
  contact: ["Contact", "General questions and partnerships."],
  about: [
    "About Fuzzy Yeti",
    "A reading workshop for people who like to make a book their own.",
  ],
  changelog: ["What’s New", "Updates from the workshop."],
  help: [
    "Help & FAQ",
    "Choose a starting point, protect a draft or troubleshoot a book.",
  ],
  privacy: [
    "Privacy",
    "What stays on your device and what you choose to share.",
  ],
  terms: ["Terms of use", "Using the workshop and handling books responsibly."],
  support: [
    "Support Fuzzy Yeti",
    "Help keep the reading workshop open to everyone.",
  ],
  licenses: [
    "Licenses",
    "Acknowledgements for the software, fonts and conversion tools.",
  ],
  tools: [
    "All Tools",
    "Read, edit, preview, write and convert DRM-free ebooks.",
  ],
  "": [
    "Reading workshop",
    "Read EPUB and KEPUB books, edit chapters and covers, or make an ebook from an article in your browser.",
  ],
};
export const routes = [...Object.keys(pages), ...tools.map((t) => t.id)];
export function describe(slug: string) {
  const tool = tools.find((t) => t.id === slug);
  const [title, description] = tool
    ? [tool.title, tool.seoDescription]
    : (pages[slug as keyof typeof pages] ?? [
        "Page missing",
        "Return to the workshop.",
      ]);
  const url = site && site + "/" + (slug ? slug + "/" : "");
  return {
    title,
    description,
    ...(url
      ? {
          alternates: { canonical: url },
          openGraph: { title, description, url, images: [site + "/card.png"] },
          twitter: {
            card: "summary_large_image" as const,
            title,
            description,
            images: [site + "/card.png"],
          },
        }
      : { robots: { index: false, follow: false } }),
  };
}
export function Information({ slug }: { slug: string }) {
  if (slug === "settings") return <SettingsPage />;
  const [title, intro] = pages[slug as keyof typeof pages];
  return (
    <article className="reference">
      <h1>{title}</h1>
      <p className="intro">{intro}</p>
      {slug === "about" && (
        <>
          <h2>From a web page to a reading chair</h2>
          <p>
            A long essay is often easier to read away from a browser full of
            tabs. A favourite book is easier to find with the right title and
            cover. Fuzzy Yeti brings those small tasks together for readers,
            writers and Kobo owners.
          </p>
          <p>
            Start with your own file or a blank page. The workshop handles books
            in your browser so you can work without an account or an upload. You
            choose when to request a public page and when to download your copy.
          </p>
          <Link prefetch={false} href="/tools">
            Explore all tools
          </Link>
        </>
      )}
      {slug === "contact" && (
        <>
          <p>
            For general enquiries or partnership proposals,{" "}
            {contact ? (
              <a href={"mailto:" + contact}>{contact}</a>
            ) : (
              "a contact address will be published before launch."
            )}
          </p>
          <p>
            For bugs, suggestions or feature requests, use{" "}
            <Link prefetch={false} href="/feedback">
              Feedback
            </Link>
            .
          </p>
        </>
      )}
      {slug === "feedback" && <Feedback />}
      {slug === "changelog" && (
        <>
          <h2>Workshop navigation</h2>
          <p>
            Search tools by name or task with Ctrl K or ⌘ K. Select a book to
            see its cover and available actions. Use Settings to manage reading
            preferences and clear individual kinds of local data.
          </p>
        </>
      )}
      {slug === "help" && (
        <>
          <h2>Frequently asked questions</h2>
          <details>
            <summary>Where are my books saved?</summary>
            <p>
              Selected files and writing drafts stay in memory until the tab
              closes or reloads. Download your work before leaving.
            </p>
          </details>
          <details>
            <summary>Can I search without sending my query?</summary>
            <p>
              Yes. Searches run locally. Only searches used to open tools appear
              in your recent history.
            </p>
          </details>
          <details>
            <summary>Why does my device look different?</summary>
            <p>
              Device Preview estimates layout. Firmware, fonts and screen
              contrast can change the result.
            </p>
          </details>
        </>
      )}
      {slug === "help" && (
        <>
          <h2>Start with a copy</h2>
          <p>
            Choose a DRM-free EPUB or KEPUB up to 32 MiB on the{" "}
            <Link prefetch={false} href="/">
              reading desk
            </Link>
            . Try the sample first. Fixed layouts, scripts and encrypted files
            may be unavailable. If a book fails, try a smaller reflowable
            edition.
          </p>
          <h2>Keep your work</h2>
          <p>
            Move between tools using the sidebar. Download before reloading or
            closing the tab. Reopen the downloaded copy to check chapters,
            covers and links. Unsaved drafts cannot be recovered after a reload.
          </p>
          <h2>Make an article</h2>
          <p>
            Use{" "}
            <Link prefetch={false} href="/article-to-epub">
              Article to EPUB
            </Link>{" "}
            to paste permitted text. If a public import fails, switch to paste
            and check image permissions. No sign-in is needed.
          </p>
          <h2>Report a problem</h2>
          <p>
            Open Feedback in the sidebar. Include steps and your browser,
            leaving out private text and addresses.
          </p>
        </>
      )}
      {slug === "privacy" && (
        <>
          <h2>On this device</h2>
          <p>
            Books, pasted writing and edits are processed locally. Drafts last
            for this tab. Up to ten committed tool searches, sidebar choices,
            reading positions, preferences and your analytics choice can persist
            in this browser. Use Settings → Clear all Fuzzy Yeti local data to
            remove them. Downloaded files remain yours.
          </p>
          <h2>When you connect</h2>
          <p>
            Our hosts receive connection information such as IP addresses to
            serve pages and protect the service. Public imports send the
            requested address to our API and the API contacts the source.
            Requested remote images also go through the API. Avoid private or
            token-bearing links. We do not store books or imported articles in
            our database. Application logs record request IDs, timings, status
            and error codes.
          </p>
          <h2>Feedback</h2>
          <p>
            Sending the form stores its fields for review and an optional
            response. We remove entries after 90 days on an hourly schedule.
            Restricted backups may retain deleted entries for up to seven
            additional days. Ask us about access or deletion using the contact
            below.
          </p>
          <h2>Optional measurement</h2>
          <p>
            With your permission in Settings, PostHog in the US receives a
            random per-page ID, repeat visit indication, tool, actions, formats,
            timing ranges and error categories. Network requests expose
            connection details. No book names, text, article addresses,
            feedback, stack traces or recordings are included. Turn this off in
            Settings to stop future reports. External support links follow the
            destination’s own privacy policy.
          </p>
        </>
      )}
      {slug === "terms" && (
        <>
          <h2>Your material</h2>
          <p>
            You retain rights to your writing. Process only material you are
            entitled to use. Respect copyright, site terms and technical
            restrictions. Do not bypass paywalls or DRM, misuse the import
            service or submit harmful content.
          </p>
          <h2>Check your copy</h2>
          <p>
            Keep originals and verify downloads before relying on them.
            Formatting and device previews can differ from the final result.
            Availability and compatibility are not guaranteed. These terms do
            not limit mandatory consumer rights.
          </p>
          <p>{process.env.SITE_JURISDICTION}</p>
        </>
      )}
      {slug === "support" && <Support />}
      {slug === "licenses" && (
        <>
          <h2>Made with open software</h2>
          <p>
            Next.js, React, Tiptap, Lucide and Tailwind power the workshop.
            Inter, Fraunces and <a href="/Literata-LICENSE.txt">Literata</a>{" "}
            shape the type. Conversion uses{" "}
            <a href="/kepubify/LICENSE.txt">Kepubify</a>.
          </p>
          <a href="/notices.txt">Read software and font notices</a>
        </>
      )}
      {["privacy", "terms"].includes(slug) && (
        <p>
          {operator && contact ? (
            <>
              {operator} · <a href={"mailto:" + contact}>{contact}</a>
            </>
          ) : (
            "Local review draft. Operator and contact pending."
          )}
        </p>
      )}
    </article>
  );
}
