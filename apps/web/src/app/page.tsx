import { describe } from "../site";
export const metadata = describe("");
import { Workshop } from "../workshop";
export default function Home() {
  return (
    <>
      <link rel="preload" as="image" href="/peak.svg" fetchPriority="high" />
      <Workshop slug="" />
    </>
  );
}
