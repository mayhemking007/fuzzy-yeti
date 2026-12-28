import Link from "next/link";
export default function Missing() {
  return (
    <article className="reference">
      <h1>Page missing</h1>
      <p>
        This page is no longer here.{" "}
        <Link href="/">Return to the reading desk</Link>
      </p>
    </article>
  );
}
