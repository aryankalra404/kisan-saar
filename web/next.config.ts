import type { NextConfig } from "next";

// A static site: Vercel serves it at the root, GitHub Pages under /kisan-saar
// (set NEXT_PUBLIC_BASE_PATH=/kisan-saar for that build).
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
