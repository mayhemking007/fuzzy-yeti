import { describe, routes, Information } from "../../site";
import { Guide } from "../../Guide";
import { tools } from "../../catalogue";
import { Workshop } from "../../workshop";
import { notFound } from "next/navigation";
export const dynamicParams = false;
export function generateStaticParams() {
  return routes.filter(Boolean).map((slug) => ({ slug }));
}
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return describe(slug);
}
export default async function Route({ params }: Props) {
  const { slug } = await params;
  if (!routes.includes(slug)) notFound();
  const tool = tools.find((t) => t.id === slug);
  if (!tool && slug !== "tools") return <Information slug={slug} />;
  return (
    <>
      {tool && tool.group !== "Create" && (
        <link rel="preload" as="image" href="/peak.svg" fetchPriority="high" />
      )}
      <Workshop slug={slug} />
      {tool && <Guide id={tool.id} />}
    </>
  );
}
