import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Self-contained server for the Docker image (see Dockerfile).
  output: "standalone",
  cacheComponents: true,
  experimental: {
    // Room for a 2 MB resume upload (and a 512 KB company logo on the job form).
    serverActions: { bodySizeLimit: "3mb" },
  },
};

export default nextConfig;
