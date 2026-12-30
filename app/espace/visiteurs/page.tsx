import type { Metadata } from "next";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { lacksFeature } from "@/lib/espace/access";
import { PlanLock } from "@/components/espace/plan-lock";
import { VisitorsTab } from "@/components/espace/visitors-tab";
import { loadStats } from "@/lib/audience/server";
import type { Stats } from "@/lib/audience/types";

export const metadata: Metadata = { title: "Visiteurs — SaaSFounder" };

export default async function VisiteursPage() {
  const { supabase, user } = await getAuth();
  const admin = createAdminClient();
  if (!supabase || !user || !admin) return null;
  if (await lacksFeature(supabase, user.id, "stats")) return <PlanLock feature="stats" />;

  let stats: Stats | null = null;
  let failed = false;
  try {
    stats = await loadStats(admin, user.id, 7);
  } catch (error) {
    console.error("visiteurs:", error instanceof Error ? error.message : error);
    failed = true;
  }
  return <VisitorsTab initial={stats} failed={failed} database={process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""} />;
}
