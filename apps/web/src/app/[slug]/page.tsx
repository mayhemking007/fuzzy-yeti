import { tools } from "../../catalogue";
import { Workshop } from "../../workshop";
import { notFound } from "next/navigation";
export const dynamicParams = false;
export function generateStaticParams() {
  return ["tools", ...tools.map((t) => t.id)].map((slug) => ({ slug }));
}
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return {
    title:
      slug === "tools" ? "All tools" : tools.find((t) => t.id === slug)?.title,
  };
}
export default async function Route({ params }: Props) {
  const { slug } = await params;
  if (slug !== "tools" && !tools.some((t) => t.id === slug)) notFound();
  return <Workshop slug={slug} />;
}
