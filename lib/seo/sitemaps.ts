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
    lastModified: new Date(p.updated_at),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));
  return [hub, ...pages];
}

/** Bump when the main pages really change: Google ignores dates that always say "today". */
const MAIN_UPDATED = new Date("2026-12-24T12:00:00Z");
export const MAIN_SITEMAP = `${SITE_URL}/principal/sitemap.xml`;

/** The pages that carry the brand, in a short sitemap Google reads quickly. */
export function mainSitemap(): MetadataRoute.Sitemap {
  const hubs = (Object.keys(FAMILIES) as SeoFamily[]).filter((f) => !isPruned(f)).map((f) => FAMILIES[f].path);
  return ["", "/a-propos", "/commencer", "/tarifs", "/business", "/blog", ...hubs].map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: MAIN_UPDATED,
    changeFrequency: "weekly" as const,
    priority: path ? 0.8 : 1,
  }));
}

/** Every section's sitemap, for robots.txt. */
export function familySitemapUrls() {
  return (Object.keys(FAMILIES) as SeoFamily[]).filter((f) => !isPruned(f)).map((f) => `${SITE_URL}${FAMILIES[f].path}/sitemap.xml`);
}
