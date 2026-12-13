import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cloudflare Pages serves the `out` directory as static files. Cache
  // Components and Partial Prefetching need a Next.js server, so they stay off.
  output: "export",
  images: { unoptimized: true },
  devIndicators: false,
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
