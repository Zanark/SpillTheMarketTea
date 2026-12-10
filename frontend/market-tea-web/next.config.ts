import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  distDir: process.env.MARKET_TEA_BUILD_DIR || ".next",
  trailingSlash: true,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  images: { unoptimized: true },
  poweredByHeader: false,
  devIndicators: false,
  experimental: { cpus: 2 },
};

export default config;
