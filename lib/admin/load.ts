import { createClient } from "@/lib/supabase/server";
import { buildFunnel, type Journey } from "@/lib/admin/signup-funnel";
import { VISIT_FUNNEL, visitRows } from "@/lib/admin/visit-funnel";

export type DayStats = { day: string; visitors: number; signups: number; pricing: number; clicks: number; stripe: number; payments: number; revenue: number };

export async function loadVisitFunnel(period: number) {
  const supabase = await createClient();
  if (!supabase) return visitRows([]);
  const { data, error } = await supabase.rpc("admin_visit_funnel", { p_days: period, p_steps: VISIT_FUNNEL.map((s) => s.keys) });
  if (error) console.error("admin_visit_funnel failed:", error.message);
  return visitRows(((data ?? []) as { idx: number; reached: number; stopped: number }[]).map((d) => ({ idx: d.idx, reached: Number(d.reached), stopped: Number(d.stopped) })));
}

export async function loadJourneys(period: number) {
  const supabase = await createClient();
  if (!supabase) return { journeys: [] as Journey[], rows: buildFunnel([]) };
  const { data, error } = await supabase.rpc("admin_signup_journeys", { p_days: period });
  if (error) console.error("admin_signup_journeys failed:", error.message);
  const journeys = ((data ?? []) as Journey[]).map((j) => ({ ...j, keys: j.keys ?? [] }));
  return { journeys, rows: buildFunnel(journeys) };
}

export async function loadDays(days: number): Promise<DayStats[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("admin_daily_stats", { p_days: days });
  if (error) console.error("admin_daily_stats failed:", error.message);
  return ((data ?? []) as Record<string, unknown>[]).map((d) => ({
    day: String(d.day),
    visitors: Number(d.visitors),
    signups: Number(d.signups),
    pricing: Number(d.pricing),
    clicks: Number(d.clicks),
    stripe: Number(d.stripe),
    payments: Number(d.payments),
    revenue: Number(d.revenue),
  }));
}

export function dayName(day: string, index?: number) {
  if (index === 0) return "Aujourd'hui";
  if (index === 1) return "Hier";
  return new Date(`${day}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
}
