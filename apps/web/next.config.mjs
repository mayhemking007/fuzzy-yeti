export default {
  output: "export",
  transpilePackages: ["@fuzzy-yeti/epub-core"],
  trailingSlash: true,
  devIndicators: false,
  // Keep contributor instructions in the repository's own AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
};
