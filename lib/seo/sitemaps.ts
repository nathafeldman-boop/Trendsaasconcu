import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { listSeoPages } from "@/lib/seo/store";
import { FAMILIES, isPruned, type SeoFamily } from "@/lib/seo/topics";

// One sitemap per section (/guides/sitemap.xml, /idees-saas/sitemap.xml…), on
// top of the full /sitemap.xml: submitted one by one in Search Console, each
// shows how many pages of its section Google has indexed.
export async function familySitemap(family: SeoFamily): Promise<MetadataRoute.Sitemap> {
  if (isPruned(family)) return [];
  const hub = { url: `${SITE_URL}${FAMILIES[family].path}`, lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.7 };
  const pages = (await listSeoPages(family)).map((p) => ({
    url: `${SITE_URL}${FAMILIES[family].path}/${p.slug}`,
    lastModified: new Date(p.published_at),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));
  return [hub, ...pages];
}

/** Every section's sitemap, for robots.txt. */
export function familySitemapUrls() {
  return (Object.keys(FAMILIES) as SeoFamily[]).filter((f) => !isPruned(f)).map((f) => `${SITE_URL}${FAMILIES[f].path}/sitemap.xml`);
}
