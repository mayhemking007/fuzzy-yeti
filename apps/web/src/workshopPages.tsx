import { YetiMascot } from "./brand";
import Link from "next/link";
import { BookOpen, Heart, LockKeyhole, Sparkles } from "lucide-react";
import { CoffeeLink, Share } from "./support";

const principles = [
  [
    LockKeyhole,
    "Your books are yours.",
    "Your local book files stay on your device.",
  ],
  [BookOpen, "Just open a book.", "No accounts or unnecessary steps."],
  [Heart, "Made for readers.", "Useful tools that get out of your way."],
  [
    Sparkles,
    "Independently built.",
    "A small project built with care and curiosity.",
  ],
] as const;

export function About() {
  return (
    <article className="editorial journal brand-story about-page">
      <header className="yeti-intro">
        <div>
          <h1>
            Meet <em>Fuzzy Yeti.</em>
          </h1>
          <p>A little corner of the internet for people who love books.</p>
        </div>
        <YetiMascot variant="friendly" size={176} />
      </header>
      <section>
        <h2>It started with a book.</h2>
        <p>
          An interesting article that would be nicer to read on an e-reader. A
          book with a cover that didn&apos;t quite feel right. An EPUB that
          needed a little fixing.
        </p>
        <p>
          Small things, really. But finding a different tool for each of them
          often took longer than the task itself.
        </p>
        <p>
          Fuzzy Yeti was built to bring those little things together. One place
          to read, create, edit and make your books a little more your own.
        </p>
      </section>
      <section>
        <h2>Good things should be simple.</h2>
        <dl className="about-principles">
          {principles.map(([Icon, title, detail]) => (
            <div key={title}>
              <dt>
                <Icon aria-hidden="true" />
                {title}
              </dt>
              <dd>{detail}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section>
        <h2>There are more pages to turn.</h2>
        <p>
          Fuzzy Yeti is still growing. There are more tools to build, things to
          improve and probably a few problems waiting to be discovered.
        </p>
        <p>
          Have an idea? Found something that doesn&apos;t work? Read a book you
          can&apos;t stop thinking about?
        </p>
        <p>There&apos;s always room for a conversation.</p>
        <div className="journal-actions about-actions">
          <Link
            prefetch={false}
            className="primary"
            href="/contact/?reason=hello"
          >
            Say hello
          </Link>
          <Link prefetch={false} href="/support/">
            Support Fuzzy Yeti
          </Link>
        </div>
      </section>
    </article>
  );
}

export function Support() {
  return (
    <article className="editorial journal brand-story">
      <header>
        <h1>Keep the Yeti going.</h1>
        <p>
          Fuzzy Yeti is a small, independent project. If you&apos;ve found it
          useful, there are a few ways to help it grow.
        </p>
      </header>
      <section className="support-feature yeti-intro">
        <div>
          <h2>Buy me a coffee.</h2>
          <p>
            A little coffee goes a long way. Your support helps cover running
            costs and makes room for more tools and improvements.
          </p>
          <CoffeeLink />
        </div>
        <YetiMascot variant="coffee-lover" size={128} />
      </section>
      <section>
        <h2>Pass it along.</h2>
        <p>
          Know someone who loves books? Share Fuzzy Yeti with them. A little
          word of mouth makes a big difference.
        </p>
        <Share />
      </section>
      <section>
        <h2>Make it better.</h2>
        <p>
          Tell me what works, what doesn&apos;t, and what you&apos;d love to see
          next.
        </p>
        <div className="journal-actions">
          <Link prefetch={false} href="/contact/?reason=bug">
            Report a bug
          </Link>
          <Link prefetch={false} href="/contact/?reason=feature">
            Suggest a feature
          </Link>
          <Link prefetch={false} href="/contact/?reason=feedback">
            Share feedback
          </Link>
        </div>
      </section>
      <section>
        <h2>Let&apos;s work together.</h2>
        <p>
          Have an idea for a collaboration or partnership? I&apos;d love to hear
          about it.
        </p>
        <Link prefetch={false} href="/contact/?reason=partnership">
          Get in touch
        </Link>
      </section>
      <section>
        <h2>Or just say hello.</h2>
        <p>
          No particular reason needed. Book recommendations are always welcome.
        </p>
        <Link prefetch={false} href="/contact/?reason=hello">
          Say hello
        </Link>
      </section>
    </article>
  );
}
