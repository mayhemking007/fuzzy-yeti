import { coffeeUrl } from "./coffee";
import { BrandMark } from "./brand";
import Link from "next/link";
export const labels: Record<string, string> = {
  tools: "All Tools",
  settings: "Settings",
  about: "About",
  help: "Help & FAQ",
  contact: "Contact",
  feedback: "Feedback",
  support: "Support Fuzzy Yeti",
  privacy: "Privacy Policy",
  terms: "Terms",
  licenses: "Licenses",
  changelog: "What’s New",
};
function links(...ids: string[]) {
  return ids.map((id) => (
    <Link key={id} prefetch={false} href={"/" + id}>
      {labels[id]}
    </Link>
  ));
}
export function Footer() {
  return (
    <footer className="product-footer">
      <div>
        <Link className="footer-brand" href="/" prefetch={false}>
          <BrandMark size={26} loading="lazy" />
          Fuzzy Yeti
        </Link>
        <p>Thoughtfully crafted tools for people who love reading.</p>
        <p>Books stay on your device. Public URL imports use our server.</p>
        <p>
          Made with care, by{" "}
          <a
            href="https://sarthak-chaturvedi.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            Sarthak
          </a>
          .
        </p>
      </div>
      <div>
        <strong>Workshop</strong>
        {links("tools", "about", "help", "changelog")}
      </div>
      <div>
        <strong>Connect</strong>
        {links("contact", "feedback", "support")}
        {coffeeUrl && (
          <a
            className="coffee-link"
            href={coffeeUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Buy me a coffee
          </a>
        )}
      </div>
      <div>
        <span>© {new Date().getFullYear()} Fuzzy Yeti</span>
        {links("privacy", "terms", "licenses")}
      </div>
    </footer>
  );
}
