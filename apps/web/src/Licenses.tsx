import { ArrowUpRight } from "lucide-react";

const software = [
  ["Next.js", "Application framework", "MIT", "https://nextjs.org/"],
  ["React", "User interface", "MIT", "https://react.dev/"],
  ["Tailwind CSS", "Styling", "MIT", "https://tailwindcss.com/"],
  ["Tiptap", "Rich text editing", "MIT", "https://tiptap.dev/"],
  ["Lucide", "Interface icons", "ISC", "https://lucide.dev/"],
  [
    "Kepubify",
    "KEPUB conversion",
    "MIT",
    "https://github.com/pgaskin/kepubify",
  ],
] as const;

const typography = [
  [
    "Inter",
    "Interface text",
    "SIL Open Font License 1.1",
    "https://rsms.me/inter/",
  ],
  [
    "Fraunces",
    "Headings",
    "SIL Open Font License 1.1",
    "https://github.com/undercasetype/Fraunces",
  ],
  [
    "Literata",
    "Ebook reading",
    "SIL Open Font License 1.1",
    "https://github.com/googlefonts/literata",
  ],
] as const;

export function Licenses() {
  return (
    <article className="reference policy">
      <h1>Built with open source.</h1>
      <p className="intro">
        Fuzzy Yeti is made possible by the work of many open-source developers
        and communities.
      </p>
      {(
        [
          ["Software", software],
          ["Typography", typography],
        ] as const
      ).map(([heading, entries]) => (
        <section key={heading}>
          <h2>{heading}</h2>
          <ul className="license-list">
            {entries.map(([name, purpose, license, url]) => (
              <li key={name}>
                <a href={url}>
                  {name} <ArrowUpRight aria-hidden="true" />
                </a>
                <span>
                  {purpose} · {license}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <h2>Third-party notices</h2>
      <p>
        <a href="/notices.txt">Read the complete software and font notices</a>.
      </p>
      <p>
        Thank you to everyone who builds and shares software for others to use.
      </p>
    </article>
  );
}
