import { YetiMascot } from "./brand";
import Link from "next/link";
import {
  ArrowRight,
  Bug,
  CircleHelp,
  Handshake,
  Lightbulb,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { CoffeeLink, Share } from "./support";

export function About() {
  return (
    <article className="journal">
      <header className="yeti-intro">
        <div>
          <div className="eyebrow">About Fuzzy Yeti</div>
          <h1>
            Meet <em>Fuzzy Yeti.</em>
          </h1>
          <p>
            Read an ebook, mend its cover, turn an essay into an EPUB or prepare
            a copy for your Kobo. Fuzzy Yeti brings those small jobs together in
            your browser.
          </p>
        </div>
        <YetiMascot variant="friendly" size={200} />
      </header>
      <section className="essay">
        <h2>Why a workshop?</h2>
        <div>
          <p>
            Sometimes all you want is to fix a misspelled author name. Other
            days you’ve saved a long article and would rather read it in a
            chair, away from a dozen open tabs.
          </p>
          <p>
            Each task is simple. Finding a different program for each one,
            learning it and moving files between them can take longer than the
            work itself. Here, you can carry a book from one tool to the next.
          </p>
        </div>
      </section>
      <section className="essay">
        <h2>What matters here</h2>
        <div>
          <p>
            Your books belong to you. Work on a copy, keep the original and
            choose what to take away. You can start without an account.
          </p>
          <p>
            When it’s time to read, the workshop steps aside. Set the type and
            spacing you like, then give the page your full attention.
          </p>
        </div>
      </section>
      <section className="essay">
        <h2>What leaves your browser?</h2>
        <div>
          <p>
            Book files, pasted text and drafts stay in this tab. Export your
            work before closing or refreshing it. If you ask to import a public
            article, our server receives its address and fetches the page.
          </p>
          <Link prefetch={false} href="/privacy">
            Read the privacy policy <ArrowRight />
          </Link>
        </div>
      </section>
      <section className="essay">
        <h2>Still taking shape</h2>
        <div>
          <p>
            What slowed you down? What would make your next book easier to
            prepare?{" "}
            <Link prefetch={false} href="/feedback/?category=bug">
              Report a problem
            </Link>{" "}
            or{" "}
            <Link prefetch={false} href="/feedback/?category=feature">
              suggest a feature
            </Link>{" "}
            to help guide the next improvement.
          </p>
          <div className="journal-actions">
            <Link prefetch={false} className="primary" href="/tools">
              Explore all tools <ArrowRight />
            </Link>
            <Link prefetch={false} href="/support">
              Support the workshop
            </Link>
          </div>
        </div>
      </section>
    </article>
  );
}

export function Contact({ email }: { email?: string }) {
  const address = email ? "mailto:" + email : "/feedback/";
  const topics = [
    {
      Icon: Mail,
      title: "General enquiries",
      text: "Ask a question about the workshop or one of its tools.",
      href: address,
      label: email || "Send a question",
    },
    {
      Icon: Bug,
      title: "Report a problem",
      text: "Tell us which tool you used, your browser and what happened. Leave out book text and private details.",
      href: "/feedback/?category=bug",
      label: "Report a bug",
    },
    {
      Icon: Lightbulb,
      title: "Suggest a feature",
      text: "Describe what you want to do and where the current tools fall short.",
      href: "/feedback/?category=feature",
      label: "Share an idea",
    },
    {
      Icon: Handshake,
      title: "Partnerships and sponsorships",
      text: "Tell us how a collaboration would help readers or writers.",
      href: address,
      label: email ? "Email a proposal" : "Send a proposal",
    },
    {
      Icon: ShieldCheck,
      title: "Privacy enquiries",
      text: "Ask how files, article imports or feedback are handled.",
      href: address,
      label: "Ask a privacy question",
    },
    {
      Icon: CircleHelp,
      title: "Help & FAQ",
      text: "Check supported formats, recover from import errors or find out how to keep your work.",
      href: "/help",
      label: "Browse help",
    },
  ];
  return (
    <article className="journal">
      <header className="yeti-intro">
        <div>
          <div className="eyebrow">Contact</div>
          <h1>
            Let’s <em>talk books.</em>
          </h1>
          <p>
            Choose a topic to get your note to the right place. If you’d like a
            reply through Feedback, include your email address.
          </p>
        </div>
        <YetiMascot variant="messenger" size={140} />
      </header>
      <div className="directory">
        {topics.map(({ Icon, title, text, href, label }) => (
          <section key={title}>
            <Icon />
            <div>
              <h2>{title}</h2>
              <p>{text}</p>
              <div className="journal-actions">
                {href.startsWith("mailto:") ? (
                  <a href={href}>{label} ↗</a>
                ) : (
                  <Link prefetch={false} href={href}>
                    {label} <ArrowRight />
                  </Link>
                )}
                {Icon === ShieldCheck && (
                  <Link prefetch={false} href="/privacy">
                    Privacy policy
                  </Link>
                )}
              </div>
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}

export function Support() {
  return (
    <article className="journal">
      <header>
        <div className="eyebrow">Support Fuzzy Yeti</div>
        <h1>
          Keep the workshop <em>going.</em>
        </h1>
        <p>
          Fuzzy Yeti is an independent collection of tools for readers and
          writers. Every tool is free to use. Here are a few ways to help.
        </p>
      </header>
      <section className="essay">
        <div>
          <h2>Buy me a coffee</h2>
          <YetiMascot
            variant="coffee-lover"
            size={120}
            className="coffee-yeti"
            loading="lazy"
          />
        </div>
        <CoffeeLink />
      </section>
      <section className="essay">
        <h2>Pass it along</h2>
        <div>
          <p>
            Know someone who reads on a Kobo or saves essays for later? Share
            the workshop with them. The link includes no book or draft.
          </p>
          <Share />
        </div>
      </section>
      <section className="essay">
        <h2>Help shape the tools</h2>
        <div>
          <p>
            A short note about something confusing or a step that worked well
            helps decide what to improve.
          </p>
          <div className="journal-actions">
            <Link prefetch={false} href="/feedback/?category=bug">
              Report a bug
            </Link>
            <Link prefetch={false} href="/feedback/?category=feature">
              Suggest a feature
            </Link>
            <Link prefetch={false} href="/feedback">
              Send feedback
            </Link>
          </div>
        </div>
      </section>
      <section className="essay">
        <h2>Work together</h2>
        <div>
          <p>
            Have a partnership or sponsorship in mind for the reading community?
          </p>
          <Link prefetch={false} href="/contact">
            Get in touch <ArrowRight />
          </Link>
        </div>
      </section>
    </article>
  );
}
