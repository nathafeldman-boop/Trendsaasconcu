import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SITE_URL } from "@/lib/site";
import { MAIN_SITEMAP } from "@/lib/seo/sitemaps";
import { inspectUrl, listSites, searchAnalytics, searchConsoleToken, sitemaps, submitSitemap } from "@/lib/seo/search-console";

// Saves what Google Search Console says about the site in the private
// search_console table (once a day by pg_cron). The answer only says which
// reports were saved: the figures never leave the database.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MIN_GAP_MS = 5 * 60_000;
const INSPECTED = ["/", "/commencer", "/blog", "/a-propos", "/guides", "/business"];

export async function GET() {
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const { data: last } = await admin.from("search_console").select("fetched_at").order("id", { ascending: false }).limit(1).maybeSingle();
  if (last && Date.now() - new Date(last.fetched_at).getTime() < MIN_GAP_MS) return NextResponse.json({ skipped: "Just saved" });

  try {
    const token = await searchConsoleToken();
    if (!token) return NextResponse.json({ skipped: "No Google key" });
    const sites = (await listSites(token)).filter((s) => s.siteUrl.includes("saasfounder"));
    const site = (sites.find((s) => s.siteUrl.startsWith("sc-domain:") && s.siteUrl.endsWith(".eu")) ?? sites.find((s) => s.siteUrl.includes(".eu")))?.siteUrl;
    if (!site) return NextResponse.json({ error: "No saasfounder.eu property for this account" }, { status: 404 });

    const known = await sitemaps(token, site);
    if (!known.sitemap?.some((s) => s.path === MAIN_SITEMAP)) await submitSitemap(token, site, MAIN_SITEMAP);

    // A sitemap Google still hasn't read is submitted again.
    for (const s of known.sitemap ?? []) if (s.isPending) await submitSitemap(token, site, s.path).catch(() => {});

    const reports: Record<string, Promise<unknown>> = {
      sites: Promise.resolve(sites),
      sitemaps: sitemaps(token, site),
      dates: searchAnalytics(token, site, ["date"], 30),
      queries: searchAnalytics(token, site, ["query"], 30),
      pages: searchAnalytics(token, site, ["page"], 30),
      // Not filtered: with a filter Google returned nothing at all, even for the
      // home page, which does get impressions. Sorted out in SQL.
      page_query: searchAnalytics(token, site, ["page", "query"], 30),
      page_date: searchAnalytics(token, site, ["page", "date"], 30),
      page_country: searchAnalytics(token, site, ["page", "country"], 30),
      ...Object.fromEntries(INSPECTED.map((path) => [`inspect:${path}`, inspectUrl(token, site, `${SITE_URL}${path}`)])),
    };
    const names = Object.keys(reports);
    const results = await Promise.allSettled(Object.values(reports));
    const rows = results.flatMap((r, i) => (r.status === "fulfilled" ? [{ site, report: names[i], data: r.value }] : []));
    const { error } = await admin.from("search_console").insert(rows);
    if (error) throw new Error(error.message);
    const failed = results.flatMap((r, i) => (r.status === "rejected" ? [`${names[i]}: ${r.reason instanceof Error ? r.reason.message : "failed"}`] : []));
    if (failed.length) console.error("search console:", failed.join(" | "));
    return NextResponse.json({ saved: rows.length, failed });
  } catch (err) {
    const message = err instanceof Error ? err.message : "failed";
    console.error("search console:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
