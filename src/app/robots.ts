import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/ota";

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        // 관리자·파트너 포털은 색인하지 않는다.
        disallow: ["/admin", "/admin/", "/partner/login", "/partner/portal", "/api/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
