import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  cacheComponents: true,
  experimental: {
    // Room for a 2 MB resume upload (and a 512 KB company logo on the job form).
    serverActions: { bodySizeLimit: "3mb" },
  },
};

export default nextConfig;
