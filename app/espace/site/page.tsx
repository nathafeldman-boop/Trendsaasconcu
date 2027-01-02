import type { Metadata } from "next";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { lacksFeature } from "@/lib/espace/access";
import { loadSite } from "@/lib/site/server";
import { hostingReady, loadHosted } from "@/lib/hosting/server";
import { SiteTab } from "@/components/espace/site-tab";

export const metadata: Metadata = { title: "Mon site — SaaSFounder" };
// Saving a site reads it live (app/api/site); this page only shows what is saved.

export default async function SitePage() {
  const { supabase, user } = await getAuth();
  const admin = createAdminClient();
  if (!supabase || !user || !admin) return null;
  const open = hostingReady();
  const [site, noCoach, hosted] = await Promise.all([
    loadSite(admin, user.id).catch((error: Error) => {
      console.error("site page:", error.message);
      return null;
    }),
    lacksFeature(supabase, user.id, "coach"),
    open
      ? loadHosted(admin, user.id).catch((error: Error) => {
          console.error("site page:", error.message);
          return null;
        })
      : null,
  ]);
  return <SiteTab initial={site} coach={!noCoach} hosting={open} initialHosted={hosted} />;
}
