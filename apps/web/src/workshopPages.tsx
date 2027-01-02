import { YetiMascot } from "./brand";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { CoffeeLink, Share } from "./support";

export function About() {
  return (
    <article className="editorial journal">
      <header className="yeti-intro">
        <div>
          <h1>
            Meet <em>Fuzzy Yeti.</em>
          </h1>
          <p>A little corner of the internet for people who love books.</p>
        </div>
        <YetiMascot variant="friendly" size={176} />
      </header>
      <section className="essay">
        <h2>How it started</h2>
        <div>
          <p>
            Hi, I&apos;m Sarthak. I&apos;m a software engineer who enjoys
            reading and building things.
          </p>
          <p>
            As someone who reads on a Kobo, I often find myself wanting to turn
            an interesting article into an ebook, fix a book cover or make a
            small change to an EPUB. Simple tasks that somehow end up involving
            several different tools.
          </p>
          <p>So I decided to build a place where I could do all of them.</p>
          <p>That&apos;s how Fuzzy Yeti came to be.</p>
        </div>
      </section>
      <section className="essay">
        <h2>A few things that matter here</h2>
        <dl className="about-principles">
          <div>
            <dt>Your books are yours.</dt>
            <dd>Most tools work directly in your browser.</dd>
          </div>
          <div>
            <dt>No accounts needed.</dt>
            <dd>Just open a book and get started.</dd>
          </div>
          <div>
            <dt>Made for readers.</dt>
            <dd>Useful tools without unnecessary complexity.</dd>
          </div>
          <div>
            <dt>Independently built.</dt>
            <dd>Made with curiosity and a love for reading.</dd>
          </div>
        </dl>
      </section>
      <section className="essay">
        <h2>Still taking shape</h2>
        <div>
          <p>
            Fuzzy Yeti is a small, growing project. There are more tools
            I&apos;d like to build, things I&apos;d like to improve and probably
            a few problems I haven&apos;t discovered yet.
          </p>
          <p>
            If you have an idea, found something that doesn&apos;t work, or just
            want to recommend a good book, I&apos;d love to hear from you.
          </p>
          <div className="journal-actions">
            <Link
              prefetch={false}
              className="primary"
              href="/contact/?reason=hello"
            >
              Say hello <ArrowRight aria-hidden="true" />
            </Link>
            <Link prefetch={false} href="/support/">
              Support Fuzzy Yeti
            </Link>
          </div>
          <p>
            <Link prefetch={false} href="/privacy/">
              Privacy Policy
            </Link>
          </p>
        </div>
      </section>
    </article>
  );
}

export function Support() {
  return (
    <article className="editorial journal">
      <header className="yeti-intro">
        <div>
          <h1>
            Support <em>Fuzzy Yeti.</em>
          </h1>
          <p>
            Fuzzy Yeti is an independent collection of tools for readers and
            writers. Every tool is free to use. If Fuzzy Yeti has been useful to
            you, here are a few ways to support it.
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
            Fuzzy Yeti with them. The link includes no book or draft.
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
            <Link prefetch={false} href="/contact/?reason=bug">
              Report a bug
            </Link>
            <Link prefetch={false} href="/contact/?reason=feature">
              Suggest a feature
            </Link>
            <Link prefetch={false} href="/contact/?reason=feedback">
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
          <Link prefetch={false} href="/contact/?reason=partnership">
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
