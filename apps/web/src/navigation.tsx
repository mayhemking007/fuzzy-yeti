import { coffeeUrl } from "./coffee";
import { BrandMark } from "./brand";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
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
  licenses: "Open Source & Licenses",
  changelog: "What’s New",
};
function links(...ids: string[]) {
  return ids.map((id) => (
    <Link
      key={id}
      prefetch={false}
      href={id === "feedback" ? "/contact/?reason=feedback" : "/" + id}
    >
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
        <p>Little tools for the love of books.</p>
        <p>Independently built. Made for readers.</p>
      </div>
      <div>
        <strong>Explore</strong>
        {links("tools", "about", "changelog", "help")}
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
            Buy me a coffee <ExternalLink size={13} aria-hidden="true" />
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
