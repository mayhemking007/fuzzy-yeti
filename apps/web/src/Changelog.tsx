import Link from "next/link";
import { releases } from "./releases";
export function Changelog() {
  return (
    <article className="editorial journal releases">
      <header>
        <h1>What’s new.</h1>
        <p>New tools, small improvements and everything in between.</p>
      </header>
      {releases.map((release) => (
        <section key={release.version ?? release.title} className="essay">
          <div>
            <strong className="eyebrow">
              {release.version ?? "First release"}
            </strong>
            {release.date && (
              <time dateTime={release.date}>{release.date}</time>
            )}
          </div>
          <div>
            <h2>{release.title}</h2>
            <p>{release.description}</p>
            {release.media && (
              <img {...release.media} alt={release.media.alt} loading="lazy" />
            )}
            {(
              [
                [release.featuresHeading ?? "New features", release.features],
                ["Improvements", release.improvements],
                ["Bug fixes", release.fixes],
              ] as const
            ).map(([title, items]) =>
              items?.length ? (
                <div key={title}>
                  <h3>{title}</h3>
                  <ul>
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
            {release.closing && <p>{release.closing}</p>}
          </div>
        </section>
      ))}
      <p>
        Have an idea for the next update?{" "}
        <Link prefetch={false} href="/contact/?reason=feedback">
          Share your feedback
        </Link>
        .
      </p>
    </article>
  );
}
