import Link from "next/link";
import { publicEmail } from "./publicEmail";

const operator = process.env.SITE_OPERATOR ?? "Sarthak Chaturvedi";
// Set to the date this revision is first published, using YYYY-MM-DD.
const privacyPublishedOn: string | undefined = undefined;

const privacySections = [
  ["books", "Your books and files"],
  ["browser", "What we save in your browser"],
  ["servers", "When we use our servers"],
  ["feedback", "Contact and feedback"],
  ["analytics", "Optional analytics"],
  ["choices", "Your privacy choices"],
  ["services", "Third-party services"],
  ["contact", "Contact"],
] as const;

function PolicyContact() {
  return (
    <p>
      {operator}
      <br />
      <a href={"mailto:" + publicEmail}>{publicEmail}</a>
    </p>
  );
}

export function PrivacyPolicy() {
  return (
    <article className="reference policy">
      <h1>Privacy Policy</h1>
      <p className="intro">
        Your books are yours. Here&apos;s what Fuzzy Yeti keeps on your device,
        what it needs to process online, and what you can choose to share.
      </p>
      {privacyPublishedOn && (
        <p>
          Last updated{" "}
          <time dateTime={privacyPublishedOn}>{privacyPublishedOn}</time>
        </p>
      )}
      <nav aria-label="Privacy Policy contents">
        <ul>
          {privacySections.map(([id, heading]) => (
            <li key={id}>
              <a href={"#" + id}>{heading}</a>
            </li>
          ))}
        </ul>
      </nav>
      <h2 id="books" tabIndex={-1}>
        Your books and files
      </h2>
      <p>
        Books you open, text you paste and edits you make are processed in your
        browser. Your ebook files are not uploaded to our servers.
      </p>
      <p>
        Your working files and drafts are temporary. Download your work before
        refreshing or closing the tab. Files you download stay on your device.
      </p>
      <h2 id="browser" tabIndex={-1}>
        What we save in your browser
      </h2>
      <p>
        Fuzzy Yeti remembers your reading settings, app appearance, sidebar
        choices, reading positions and analytics choice. It also saves up to ten
        searches you submit. You can manage or clear this information in
        Settings.
      </p>
      <h2 id="servers" tabIndex={-1}>
        When we use our servers
      </h2>
      <p>
        If you import a public article, our server receives the link and fetches
        the page. It also fetches remote images when you request them. Use
        public links and avoid links that include passwords, access tokens or
        other credentials. Fuzzy Yeti does not keep copies of imported articles
        or ebook files on its servers.
      </p>
      <p>
        Our hosting providers receive connection information, including IP
        addresses, to operate and protect the service. Application logs record
        technical details such as request IDs, response times, status and error
        codes to help diagnose problems.
      </p>
      <h2 id="feedback" tabIndex={-1}>
        Contact and feedback
      </h2>
      <p>
        When you submit the contact form, Resend delivers your message and the
        information you provide to my inbox. Cloudflare Turnstile helps protect
        the form from spam. Messages may be retained by the delivery provider
        and in my inbox to respond to enquiries, investigate problems and
        improve Fuzzy Yeti.
      </p>
      <p>
        A message and a contact reason are required. Your name and, where
        offered, the tool you used are optional. A reply email is optional
        except for partnership enquiries. If you email me directly, you use your
        own email provider.
      </p>
      <h2 id="analytics" tabIndex={-1}>
        Optional analytics
      </h2>
      <p>
        With your permission, Fuzzy Yeti uses PostHog in the United States to
        understand which pages and tools people use and where things go wrong.
        Reports can include actions, file formats, performance ranges and error
        categories. They exclude book titles and contents, filenames, personal
        writing, article URLs, contact messages, stack traces and recordings.
      </p>
      <p>
        A random browser identifier lets us recognize return visits for up to
        180 days. A separate session identifier groups actions during a visit
        and expires after 30 minutes of inactivity. These identifiers are
        pseudonymous, meaning they link activity without using your name.
        Analytics requests also expose connection details to PostHog.
      </p>
      <p>
        Your browser remembers either consent choice for 180 days. Declining
        does not store an analytics identifier. If browser storage is
        unavailable, your choice may only last for the current page. PostHog
        stores reports separately, so they may remain after the identifiers
        expire in your browser. Analytics is processed in the United States,
        which may be outside your country.
      </p>
      <h2 id="choices" tabIndex={-1}>
        Your privacy choices
      </h2>
      <p>
        Open{" "}
        <Link href="/settings/#privacy">
          Privacy and local data in Settings
        </Link>{" "}
        to turn Usage analytics on or off. Turning it off stops future reports
        and removes the analytics identifiers from your browser. You can also
        clear search history, forget reading positions, reset your app or
        reading preferences, or clear all Fuzzy Yeti local data.
      </p>
      <p>
        Clearing local data or withdrawing consent does not automatically delete
        information already held by a provider or in my inbox. Email me to ask
        about access to or deletion of personal information.
      </p>
      <h2 id="services" tabIndex={-1}>
        Third-party services
      </h2>
      <ul>
        <li>
          <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a>{" "}
          hosts the website and helps route incoming email.
        </li>
        <li>
          <a href="https://render.com/privacy">Render</a> hosts the server for
          article imports, remote images and contact submissions.
        </li>
        <li>
          <a href="https://www.cloudflare.com/turnstile-privacy-policy/">
            Cloudflare Turnstile
          </a>{" "}
          helps protect the contact form from spam.
        </li>
        <li>
          <a href="https://resend.com/legal/privacy-policy">Resend</a> delivers
          contact form messages.
        </li>
        <li>
          <a href="https://posthog.com/privacy">PostHog</a> processes analytics
          when you opt in.
        </li>
      </ul>
      <p>
        <a href="https://buymeacoffee.com/privacy-policy">Buy Me a Coffee</a> is
        a separate website you can choose to visit through a support link. Its
        own privacy policy applies when you visit or donate.
      </p>
      <h2 id="contact" tabIndex={-1}>
        Contact
      </h2>
      <p>
        For questions about privacy or personal information, contact me at the
        address below.
      </p>
      <PolicyContact />
    </article>
  );
}

export function TermsOfUse() {
  return (
    <article className="reference policy">
      <h1>Terms of Use</h1>
      <p className="intro">
        Fuzzy Yeti gives you tools to read, edit, create, preview and convert
        ebooks.
      </p>
      <h2>Your books and writing</h2>
      <p>
        You keep any rights you hold in the books and writing you bring to Fuzzy
        Yeti. Only process material you have permission to use. Respect
        copyright, the terms of websites you use and any restrictions on the
        material.
      </p>
      <h2>Supported files and public articles</h2>
      <p>
        Which files you can open depends on the tool. Fuzzy Yeti supports
        DRM-free EPUB and KEPUB files, and EPUB to KEPUB conversion. Only import
        public articles you have permission to use, and follow the source
        website’s terms. Do not bypass paywalls or DRM.
      </p>
      <h2>Saving and checking your work</h2>
      <p>
        Working files and drafts are temporary. Keep your original files and
        export your work before refreshing or closing the tab. Check the
        downloaded copy before relying on it. Conversions may change formatting,
        and a device preview only approximates how the result will look on a
        real device.
      </p>
      <h2>Using the service responsibly</h2>
      <p>
        Use Fuzzy Yeti lawfully. Do not interfere with the service, evade its
        limits, misuse the import tools or submit harmful content.
      </p>
      <h2>Donations and other websites</h2>
      <p>
        Donations are voluntary. You can use the tools without donating.
        External websites, including any donation provider, set their own terms
        and privacy policies.
      </p>
      <h2>Availability and limitations</h2>
      <p>
        Tools may change or become unavailable. Fuzzy Yeti does not guarantee
        uninterrupted access, conversion accuracy or compatibility with a
        particular file, browser or device. These terms do not limit your
        mandatory consumer rights.
      </p>
      {process.env.SITE_JURISDICTION && <p>{process.env.SITE_JURISDICTION}</p>}
      <h2>Contact</h2>
      <PolicyContact />
    </article>
  );
}
