import type { MetadataRoute } from "next";
import { getPublishedPensions } from "@/lib/data";
import { siteUrl } from "@/lib/ota";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();
  const pensions = await getPublishedPensions();

  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/partner`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];

  for (const pension of pensions) {
    entries.push({
      url: `${base}/pensions/${pension.slug}`,
      lastModified: new Date(pension.updated_at ?? now),
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  return entries;
}
