import Link from "next/link";
import { publicEmail } from "./publicEmail";

const operator = process.env.SITE_OPERATOR ?? "Sarthak Chaturvedi";
const revisedOn = "2027-01-02";

const privacySections = [
  ["books", "Your books and files"],
  ["browser", "Information we process"],
  ["feedback", "Contact and feedback"],
  ["analytics", "Optional analytics"],
  ["choices", "Your privacy choices"],
  ["services", "Third-party services"],
  ["contact", "Contact us"],
] as const;

function PolicyContact() {
  return (
    <p>
      Fuzzy Yeti
      <br />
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
      <RevisionDate />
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
        Information we process
      </h2>
      <p>
        Fuzzy Yeti remembers your reading settings, app appearance, sidebar
        choices, reading positions and analytics choice. It also saves up to ten
        searches you submit. You can manage or clear this information in
        Settings.
      </p>
      <p id="servers" tabIndex={-1}>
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
        When you submit the contact form, we process your message and the
        information you provide to deliver it and prevent spam. The delivery
        provider may retain messages. We may keep them in the inbox to respond,
        investigate problems and improve Fuzzy Yeti.
      </p>
      <p>
        A message and a contact reason are required. Your name and, where
        offered, the tool you used are optional. A reply email is optional
        except for partnership enquiries. If you email us directly, you use your
        own email provider.
      </p>
      <h2 id="analytics" tabIndex={-1}>
        Optional analytics
      </h2>
      <p>
        With your permission, we use analytics to understand which pages and
        tools people use and where things go wrong. Reports can include actions,
        file formats, performance ranges and error categories. They exclude book
        titles and contents, filenames, personal writing, article URLs, contact
        messages, stack traces and recordings.
      </p>
      <p>
        A random browser identifier lets us recognize return visits for up to
        180 days. A separate session identifier groups actions during a visit
        and expires after 30 minutes of inactivity. These identifiers are
        pseudonymous, meaning they link activity without using your name.
        Analytics requests also expose connection details to the analytics
        provider.
      </p>
      <p>
        Your browser remembers either consent choice for 180 days. Declining
        does not store an analytics identifier. If browser storage is
        unavailable, your choice may only last for the current page. The
        analytics provider stores reports separately, so they may remain after
        the identifiers expire in your browser.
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
        information already held by a provider or in the contact inbox. Email us
        to ask about access to or deletion of personal information.
      </p>
      <h2 id="services" tabIndex={-1}>
        Third-party services
      </h2>
      <p>
        Fuzzy Yeti uses third-party services to operate the website, deliver
        messages, prevent abuse and understand how the tools are used.
      </p>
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
          <a href="https://posthog.com/privacy">PostHog</a> processes optional
          usage analytics in the United States.
        </li>
      </ul>
      <p>
        These providers process information necessary to provide their services.
        Some information may be processed outside your country of residence.
      </p>
      <p>
        <a href="https://buymeacoffee.com/privacy-policy">Buy Me a Coffee</a> is
        a separate website you can choose to visit through a support link. Its
        own terms and privacy policy apply when you visit or contribute.
      </p>
      <h2 id="contact" tabIndex={-1}>
        Contact us
      </h2>
      <p>
        For questions about this policy or your personal information, please
        contact:
      </p>
      <PolicyContact />
    </article>
  );
}

function RevisionDate() {
  return (
    <p>
      Last updated <time dateTime={revisedOn}>January 2, 2027</time>
    </p>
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
      <RevisionDate />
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
      <h2>Your files and work</h2>
      <p>
        Working files and drafts are temporary. Keep your original files and
        export your work before refreshing or closing the tab. Check the
        downloaded copy before relying on it. Conversions may change formatting,
        and a device preview only approximates how the result will look on a
        real device.
      </p>
      <h2>Acceptable use</h2>
      <p>
        Use Fuzzy Yeti lawfully. Do not interfere with the service, evade its
        limits, misuse the import tools or submit harmful content.
      </p>
      <h2>Voluntary support and external services</h2>
      <p>
        Contributions are voluntary. Everyone can use the tools for free.
        External services, including Buy Me a Coffee, have their own terms and
        privacy policies.
      </p>
      <h2>Service availability and limitations</h2>
      <p>
        Tools may change or become unavailable. Fuzzy Yeti does not guarantee
        uninterrupted access, conversion accuracy or compatibility with a
        particular file, browser or device. These terms do not limit your
        mandatory consumer rights.
      </p>
      {process.env.SITE_JURISDICTION && <p>{process.env.SITE_JURISDICTION}</p>}
      <h2>Contact us</h2>
      <PolicyContact />
    </article>
  );
}
