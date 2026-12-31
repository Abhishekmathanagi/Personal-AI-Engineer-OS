import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: { position: "bottom-right" }, // keeps the dev badge off the sidebar button
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: import.meta.dirname, // a second lockfile in the parent folder confuses auto-detection
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
