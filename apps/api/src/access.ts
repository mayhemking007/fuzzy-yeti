import type { Router } from "express";
export function browserAccess(router: Router) {
  const origins = new Set(
    process.env.WEB_ORIGIN
      ? [process.env.WEB_ORIGIN]
      : ["http://127.0.0.1:3000", "http://localhost:3000"],
  );
  router.use((req, res, next) => {
    res
      .set("Cache-Control", "no-store")
      .set("X-Content-Type-Options", "nosniff");
    const origin = req.get("origin");
    if (origin && !origins.has(origin)) {
      res.sendStatus(403);
      return;
    }
    if (origin) res.set("Access-Control-Allow-Origin", origin).vary("Origin");
    if (req.method === "OPTIONS") {
      res
        .set("Access-Control-Allow-Methods", "POST")
        .set("Access-Control-Allow-Headers", "Content-Type")
        .sendStatus(204);
      return;
    }
    next();
  });
}
