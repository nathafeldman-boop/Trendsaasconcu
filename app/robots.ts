import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { familySitemapUrls, MAIN_SITEMAP } from "@/lib/seo/sitemaps";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/espace",
        "/admin",
        "/api",
        "/auth",
        "/connexion",
        "/inscription",
        "/mot-de-passe-oublie",
        "/reinitialiser-mot-de-passe",
        "/acces",
        "/simulation",
        "/lancer",
        "/createurs",
      ],
    },
    sitemap: [MAIN_SITEMAP, `${SITE_URL}/sitemap.xml`, `${SITE_URL}/blog/sitemap.xml`, ...familySitemapUrls()],
  };
}
