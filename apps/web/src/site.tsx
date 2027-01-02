import { HelpCentre } from "./HelpCentre";
import { Changelog } from "./Changelog";
import { SettingsPage } from "./settings";
import { Contact, FeedbackRedirect } from "./feedback";
import { PrivacyPolicy, TermsOfUse } from "./policies";
import { Licenses } from "./Licenses";
import { tools } from "./catalogue";
import { pages } from "./pages";
import { About, Support } from "./workshopPages";

const site = process.env.NEXT_PUBLIC_SITE_ORIGIN;
export const routes = [...Object.keys(pages), ...tools.map((t) => t.id)];
export function describe(slug: string) {
  const tool = tools.find((t) => t.id === slug);
  const [title, description] = tool
    ? [tool.title, tool.seoDescription]
    : (pages[slug as keyof typeof pages] ?? [
        "Page missing",
        "Return to the home page.",
      ]);
  const canonicalSlug = slug === "feedback" ? "contact" : slug;
  const url = site && site + "/" + (canonicalSlug ? canonicalSlug + "/" : "");
  return {
    title,
    description,
    ...(url
      ? {
          alternates: { canonical: url },
          openGraph: { title, description, url, images: [site + "/card.png"] },
          twitter: {
            card: "summary_large_image" as const,
            title,
            description,
            images: [site + "/card.png"],
          },
        }
      : { robots: { index: false, follow: false } }),
  };
}
export function Information({ slug }: { slug: string }) {
  if (slug === "about") return <About />;
  if (slug === "contact") return <Contact />;
  if (slug === "support") return <Support />;
  if (slug === "settings") return <SettingsPage />;
  if (slug === "help") return <HelpCentre />;
  if (slug === "changelog") return <Changelog />;
  if (slug === "feedback") return <FeedbackRedirect />;
  if (slug === "privacy") return <PrivacyPolicy />;
  if (slug === "terms") return <TermsOfUse />;
  if (slug === "licenses") return <Licenses />;
  return null;
}
