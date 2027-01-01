import type { Metadata } from "next";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { projectsState } from "@/lib/projects/server";
import { ProjectsTab } from "@/components/espace/projects-tab";

export const metadata: Metadata = { title: "Mes projets — SaaSFounder" };

export default async function ProjetsPage({ searchParams }: { searchParams: Promise<{ paye?: string }> }) {
  const { user } = await getAuth();
  const admin = createAdminClient();
  if (!user || !admin) return null;
  const [state, { paye }, { data }] = await Promise.all([
    projectsState(admin, user.id),
    searchParams,
    admin.from("second_projects").select("subscription_id").eq("user_id", user.id).maybeSingle(),
  ]);
  return <ProjectsTab state={state} justPaid={paye === "1"} canManage={Boolean(data?.subscription_id)} />;
}
