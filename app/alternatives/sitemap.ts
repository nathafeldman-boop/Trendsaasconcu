import { familySitemap } from "@/lib/seo/sitemaps";

export const revalidate = 3600;

export default function sitemap() {
  return familySitemap("alternatives");
}
