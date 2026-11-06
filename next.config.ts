import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  cacheComponents: true,
  experimental: {
    // Room for a 512 KB company logo plus the rest of the job form.
    serverActions: { bodySizeLimit: "1.5mb" },
  },
};

export default nextConfig;
