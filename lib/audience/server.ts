import type { createAdminClient } from "@/lib/supabase/admin";
import { AdviceSchema, FunnelSchema, suggestFunnel, type FunnelResult, type Report, type Stats } from "@/lib/audience/types";

type AdminClient = NonNullable<ReturnType<typeof createAdminClient>>;

/** The member's site and everything its tab shows; null until they add one. Callers check the plan first. */
export async function loadStats(admin: AdminClient, userId: string, days: number): Promise<Stats | null> {
  const { data: site, error } = await admin
    .from("site_stats")
    .select("id, key, domain, funnel, advice, other_host, first_event_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`site_stats: ${error.message}`);
  if (!site) return null;

  const month = `${new Date().toISOString().slice(0, 7)}-01`;
  const saved = FunnelSchema.safeParse(site.funnel);
  const [report, usage, profile] = await Promise.all([
    admin.rpc("stats_report", { p_site: site.id, p_days: days }),
    admin.from("site_usage").select("events").eq("site_id", site.id).eq("month", month).maybeSingle(),
    admin.from("profiles").select("plan, is_admin").eq("id", userId).single(),
  ]);
  if (report.error) throw new Error(`stats_report: ${report.error.message}`);
  const data = report.data as Report;
  const steps = saved.success ? saved.data : suggestFunnel(data);
  const [funnel, quota] = await Promise.all([
    steps.length > 1 ? admin.rpc("stats_funnel", { p_site: site.id, p_days: days, p_steps: steps }) : null,
    admin.rpc("stats_quota", { p_plan: profile.data?.is_admin ? null : profile.data?.plan ?? null }),
  ]);
  if (funnel?.error) throw new Error(`stats_funnel: ${funnel.error.message}`);
  const advice = AdviceSchema.safeParse(site.advice);

  return {
    site: { key: site.key, domain: site.domain, otherHost: site.other_host, connected: !!site.first_event_at },
    days,
    report: data,
    steps,
    saved: saved.success,
    funnel: (funnel?.data as FunnelResult | null) ?? null,
    usage: { used: usage.data?.events ?? 0, quota: Number(quota.data ?? 0) },
    advice: advice.success ? { ...advice.data, at: String((site.advice as { at?: unknown }).at ?? "") } : null,
  };
}
