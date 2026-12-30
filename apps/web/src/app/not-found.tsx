import Link from "next/link";
import { YetiMascot } from "../brand";
export default function Missing() {
  return (
    <article className="reference missing-page">
      <YetiMascot variant="confused" size={144} loading="lazy" />
      <h1>Well, this is a strange chapter.</h1>
      <p>
        We couldn’t find that page. It may have moved or the link may be out of
        date.
      </p>
      <Link prefetch={false} className="primary" href="/">
        Back to home
      </Link>{" "}
      <Link prefetch={false} href="/tools">
        Explore all tools
      </Link>
    </article>
  );
}
