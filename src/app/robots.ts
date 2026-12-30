import type { MetadataRoute } from "next";
import { isTesting, siteOrigin } from "@/lib/jobs/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin/", "/api/"] },
    ...(isTesting ? {} : { sitemap: siteOrigin + "/sitemap.xml" }),
  };
}
