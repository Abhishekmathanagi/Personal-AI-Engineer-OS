import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseEnv } from "node:util";

import type { NextConfig } from "next";

// The frontend and backend share one .env file in the project root. Only the public
// values are read here, so backend secrets never enter the frontend.
const rootEnvFile = join(import.meta.dirname, "..", ".env");
if (existsSync(rootEnvFile)) {
  for (const [key, value] of Object.entries(parseEnv(readFileSync(rootEnvFile, "utf8")))) {
    if (key.startsWith("NEXT_PUBLIC_")) process.env[key] ??= value;
  }
}

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" }, // no site can embed the app
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const nextConfig: NextConfig = {
  headers: async () => [{ source: "/:path*", headers: SECURITY_HEADERS }],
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
