import { YetiMascot } from "./brand";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MessageForm } from "./feedback";
import { CoffeeLink, Share } from "./support";

export function About() {
  return (
    <article className="editorial journal">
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
        <YetiMascot variant="friendly" size={176} />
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

export function Contact() {
  return (
    <article className="editorial contact-page">
      <header>
        <YetiMascot variant="messenger" size={144} />
        <h1>
          Say <em>hello.</em>
        </h1>
        <p>I built Fuzzy Yeti because I love books and making useful things.</p>
        <p>
          Have a book recommendation, a question, an idea for working together,
          or just want to say hi? I’d love to hear from you.
        </p>
        <p>You don’t need a particular reason to reach out.</p>
        <p>
          Have an issue with a tool or an idea for a feature?{" "}
          <Link prefetch={false} href="/feedback/">
            Send feedback instead
          </Link>
          .
        </p>
      </header>
      <MessageForm contact />
    </article>
  );
}
export function Support() {
  return (
    <article className="editorial journal">
      <header className="yeti-intro">
        <div>
          <div className="eyebrow">Support Fuzzy Yeti</div>
          <h1>
            Keep the workshop <em>going.</em>
          </h1>
          <p>
            Fuzzy Yeti is an independent collection of tools for readers and
            writers. Every tool is free to use. If the workshop has been useful
            to you, here are a few ways to help keep it going.
          </p>
        </div>
        <YetiMascot variant="coffee-lover" size={160} />
      </header>
      <section className="essay">
        <h2>Buy me a coffee</h2>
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
          <Link prefetch={false} href="/contact/?reason=collaboration">
            Get in touch <ArrowRight />
          </Link>
        </div>
      </section>
      <section className="essay">
        <h2>A conversation counts, too.</h2>
        <div>
          <p>
            A book recommendation or a simple hello can make my day. If you’d
            like to talk about books, building things or anything in between,
            I’d love to hear from you.
          </p>
          <Link prefetch={false} href="/contact/?reason=hello">
            Say hi to the person behind Fuzzy Yeti <ArrowRight />
          </Link>
        </div>
      </section>
    </article>
  );
}
