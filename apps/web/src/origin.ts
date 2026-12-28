export function apiOrigin() {
  return (
    process.env.NEXT_PUBLIC_API_ORIGIN ??
    (["localhost", "127.0.0.1"].includes(location.hostname)
      ? "http://127.0.0.1:4000"
      : "")
  );
}
