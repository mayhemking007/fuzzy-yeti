import { HelpCentre } from "./HelpCentre";
import { Changelog } from "./Changelog";
import { SettingsPage } from "./settings";
import { Contact, FeedbackRedirect } from "./feedback";
import { publicEmail } from "./publicEmail";
import { tools } from "./catalogue";
import { pages } from "./pages";
import { About, Support } from "./workshopPages";

const site = process.env.NEXT_PUBLIC_SITE_ORIGIN;
const operator = process.env.SITE_OPERATOR,
  contact = publicEmail;
export const routes = [...Object.keys(pages), ...tools.map((t) => t.id)];
export function describe(slug: string) {
  const tool = tools.find((t) => t.id === slug);
  const [title, description] = tool
    ? [tool.title, tool.seoDescription]
    : (pages[slug as keyof typeof pages] ?? [
        "Page missing",
        "Return to the workshop.",
      ]);
  const canonicalSlug = slug === "feedback" ? "contact" : slug;
  const url = site && site + "/" + (canonicalSlug ? canonicalSlug + "/" : "");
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
  if (slug === "about") return <About />;
  if (slug === "contact") return <Contact />;
  if (slug === "support") return <Support />;
  if (slug === "settings") return <SettingsPage />;
  if (slug === "help") return <HelpCentre />;
  if (slug === "changelog") return <Changelog />;
  const [title, intro] = pages[slug as keyof typeof pages];
  if (slug === "feedback") return <FeedbackRedirect />;
  return (
    <article className="reference">
      <h1>{title}</h1>
      <p className="intro">{intro}</p>
      {slug === "privacy" && (
        <>
          <h2>On this device</h2>
          <p>
            Books, pasted writing and edits are processed locally. Drafts last
            for this tab. Up to ten committed searches, sidebar choices, reading
            positions, preferences and your analytics choice can persist in this
            browser. Use Settings → Clear all Fuzzy Yeti local data to remove
            them. Downloaded files remain yours.
          </p>
          <h2>When you connect</h2>
          <p>
            Our hosts receive connection information such as IP addresses to
            serve pages and protect the service. Public imports send the
            requested address to our API and the API contacts the source.
            Requested remote images also go through the API. Avoid private or
            token-bearing links. We do not retain books or imported articles.
            Application logs record request IDs, timings, status and error
            codes.
          </p>
          <h2>Contact and feedback</h2>
          <p>
            Cloudflare Turnstile checks for spam on the Contact page. When you
            submit, our API sends your message and chosen fields through Resend
            to my inbox, where they may be retained. Name and reply email are
            optional except that partnership enquiries need an email address.
            This is separate from local ebook processing. Direct email uses your
            mail provider. Contact me about access or deletion.
          </p>
          <h2>Optional measurement</h2>
          <p>
            If you allow analytics, PostHog (US) receives predefined page and
            tool names, actions, formats, timing ranges and error categories. A
            random browser ID links visits for up to 180 days. A separate
            session ID changes after 30 minutes of inactivity. These IDs are
            pseudonymous. Network requests expose connection details. We exclude
            book names, text, filenames, article addresses, feedback, stack
            traces and recordings.
          </p>
          <p>
            We remember either choice in this browser for 180 days. Rejection
            stores no analytics ID. If storage is blocked, your choice may last
            only for the current page. Change your choice under Settings →
            Privacy and local data. Turning analytics off removes the IDs and
            stops future reports. It does not erase reports already received by
            PostHog. Contact us about deletion. External support links follow
            the destination’s own privacy policy.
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
