import Link from "next/link";
export const labels: Record<string, string> = {
  tools: "All Tools",
  settings: "Settings",
  about: "About",
  help: "Help & FAQ",
  contact: "Contact",
  feedback: "Feedback",
  support: "Support Fuzzy Yeti",
  privacy: "Privacy",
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
        <h2>Fuzzy Yeti</h2>
        <p>Thoughtfully crafted tools for people who love reading.</p>
        <p>Books stay on your device. Public imports use our server.</p>
      </div>
      <div>
        <strong>Workshop</strong>
        {links("tools", "about", "help", "changelog")}
      </div>
      <div>
        <strong>Connect</strong>
        {links("contact", "feedback", "support")}
      </div>
      <div>
        <span>© {new Date().getFullYear()} Fuzzy Yeti</span>
        {links("privacy", "terms", "licenses")}
      </div>
    </footer>
  );
}
