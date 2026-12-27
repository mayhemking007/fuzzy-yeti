import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Keep Kepubify's native ES modules and relative WASM URL together for
// both Next dev and static export. Only the conversion worker loads them.
const dist = dirname(fileURLToPath(import.meta.resolve("kepubify")));
const assets = fileURLToPath(new URL("./public/kepubify/", import.meta.url));
mkdirSync(assets, { recursive: true });
for (const file of readdirSync(dist)) {
  if (
    file === "index.js" ||
    file.startsWith("chunk-") ||
    file === "kepubify.wasm"
  )
    copyFileSync(join(dist, file), join(assets, file));
}
copyFileSync(join(dist, "../LICENSE"), join(assets, "LICENSE.txt"));

export default {
  output: "export",
  transpilePackages: ["@fuzzy-yeti/epub-core"],
  trailingSlash: true,
  devIndicators: false,
  // Keep contributor instructions in the repository's own AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
};
