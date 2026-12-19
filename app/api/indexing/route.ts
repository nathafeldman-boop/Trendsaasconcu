import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SITE_URL } from "@/lib/site";
import { publishedPosts } from "@/lib/blog";
import { listSeoPages } from "@/lib/seo/store";
import { FAMILIES, isPruned, type SeoFamily } from "@/lib/seo/topics";
import { indexingConfigured, notifyGoogle } from "@/lib/seo/google-indexing";

// Once a day (pg_cron, migration 0049): sends Google up to 200 pages not
// sent yet, most important first (main pages, then the families that rank
// best on Search Console: "jeunes", guides...). Sent pages are logged in
// google_indexing (url, sent_at) so each one is sent once.
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const DAILY = 190;
const FAMILY_ORDER: SeoFamily[] = ["jeunes", "guides", "argent", "idees", "application", "glossaire"];

export async function GET() {
  if (!(await indexingConfigured())) return NextResponse.json({ skipped: "GOOGLE_INDEXING_KEY missing" });
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Not configured" }, { status: 503 });

  const main = ["", "/commencer", "/tarifs", "/blog", "/a-propos", ...(Object.keys(FAMILIES) as SeoFamily[]).filter((f) => !isPruned(f)).map((f) => FAMILIES[f].path)].map((p) => `${SITE_URL}${p}`);
  const posts = publishedPosts().map((p) => `${SITE_URL}/blog/${p.slug}`);
  const seo = await listSeoPages();
  const rank = (f: SeoFamily) => FAMILY_ORDER.indexOf(f);
  const generated = seo.filter((p) => !isPruned(p.family))
    .sort((a, b) => rank(a.family) - rank(b.family) || b.published_at.localeCompare(a.published_at))
    .map((p) => `${SITE_URL}${FAMILIES[p.family].path}/${p.slug}`);
  const all = [...new Set([...main, ...posts, ...generated])];

  const { data: sent, error } = await admin.from("google_indexing").select("url");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const done = new Set((sent ?? []).map((r) => r.url as string));
  const batch = all.filter((u) => !done.has(u)).slice(0, DAILY);

  try {
    const { accepted, errors } = await notifyGoogle(batch);
    if (accepted.length) await admin.from("google_indexing").insert(accepted.map((url) => ({ url })));
    if (errors.length) console.error("Google indexing errors:", errors.slice(0, 5));
    return NextResponse.json({ total: all.length, alreadySent: done.size, sent: accepted.length, errors: errors.length, firstError: errors[0] ?? null });
  } catch (err) {
    console.error("Google indexing failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: err instanceof Error ? err.message : "failed" }, { status: 502 });
  }
}
