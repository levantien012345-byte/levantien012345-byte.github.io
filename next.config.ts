import type { NextConfig } from "next";
import { assertReviewSwitch } from "./scripts/review-unlock-guard.mjs";

// v2 section 6: refuse to build main or a store build while REVIEW_UNLOCK_ALL is on.
assertReviewSwitch();

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  allowedDevOrigins: ["127.0.0.1"],
  images: { unoptimized: true },
  // A static PWA has no Node server, so Cache Components stay off.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
