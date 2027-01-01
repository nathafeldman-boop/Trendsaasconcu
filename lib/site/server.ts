import "server-only";
import type { createAdminClient } from "@/lib/supabase/admin";
import { AdviceSchema } from "@/lib/audience/types";
import { netlifyHost } from "@/lib/launch/netlify";
import { checkSite, siteChanges } from "@/lib/site/check";
import { publicUrl } from "@/lib/site/fetch";
import type { SiteReport, SiteState } from "@/lib/site/types";

type Admin = NonNullable<ReturnType<typeof createAdminClient>>;

const MIN_BETWEEN_MS = 15_000;
const HISTORY = 12;
const COLUMNS = "url, report, history, advice, checked_at";
type Row = { url: string; report: unknown; history: unknown; advice: unknown; checked_at: string | null };

function toState(row: Row): SiteState {
  const advice = AdviceSchema.safeParse(row.advice);
  return {
    url: row.url,
    checkedAt: row.checked_at,
    report: (row.report as SiteReport | null) ?? null,
    history: Array.isArray(row.history) ? (row.history as SiteState["history"]) : [],
    advice: advice.success ? { ...advice.data, at: String((row.advice as { at?: unknown }).at ?? "") } : null,
  };
}

export async function loadSite(admin: Admin, userId: string): Promise<SiteState | null> {
  const { data, error } = await admin.from("member_sites").select(COLUMNS).eq("user_id", userId).maybeSingle();
  if (error) throw new Error(`member_sites: ${error.message}`);
  return data ? toState(data as Row) : null;
}

/** The address as we keep it, or null: our own pages and private addresses are refused. */
export function siteAddress(input: string) {
  const url = publicUrl(input.slice(0, 400));
  if (!url || /(^|\.)(saasfounder\.eu|trendsaasconcu\.vercel\.app)$/i.test(url.hostname)) return null;
  return `${url.origin}${url.pathname === "/" ? "" : url.pathname}`;
}

/** Saves the address if it is new, reads the page and keeps what changed. */
export async function refreshSite(admin: Admin, userId: string, newUrl?: string): Promise<SiteState | null> {
  let site = await loadSite(admin, userId);
  const url = newUrl ?? site?.url;
  if (!url) return null;
  const same = site?.url === url;
  if (same && site?.checkedAt && Date.now() - Date.parse(site.checkedAt) < MIN_BETWEEN_MS) return site;
  if (!same) site = null;

  const report = await checkSite(url);
  const checkedAt = new Date().toISOString();
  const changes = siteChanges(site?.report ?? null, report);
  const history = [...(changes.length ? [{ at: checkedAt, changes }] : []), ...(site?.history ?? [])].slice(0, HISTORY);
  // A site that is down for a moment keeps its last good read to compare with.
  const kept = !report.reachable && site?.report?.reachable ? { ...site.report, ...report, lines: site.report.lines, title: site.report.title, h1: site.report.h1, price: site.report.price } : report;
  const { data, error } = await admin
    .from("member_sites")
    .upsert({ user_id: userId, url, report: kept, history, checked_at: checkedAt, ...(same ? {} : { advice: null }) })
    .select(COLUMNS)
    .single();
  if (error) throw new Error(`member_sites: ${error.message}`);

  // Pilote auto asks for the same address when it is a Netlify one.
  const host = !same && netlifyHost(url);
  if (host) {
    const { data: launch } = await admin.from("launch_state").select("site_url").eq("user_id", userId).maybeSingle();
    if (!launch?.site_url) await admin.from("launch_state").upsert({ user_id: userId, site_url: `https://${host}` });
  }
  return toState(data as Row);
}
