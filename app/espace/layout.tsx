import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createStripeClient } from "@/lib/stripe/client";
import { healAccess } from "@/lib/stripe/heal-access";
import { EspaceShell } from "@/components/espace/espace-shell";

export const metadata: Metadata = {
  title: "Ton espace — SaaSFounder",
  robots: { index: false, follow: false },
};

// Always re-check the session server-side — never cache an auth decision.
export const dynamic = "force-dynamic";

export default async function EspaceLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await getAuth();
  if (!supabase || !user) redirect("/connexion");

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name, has_access, is_admin, stripe_customer_id")
    .eq("id", user.id)
    .single();

  let hasAccess = Boolean(profile?.has_access);
  if (!hasAccess && !profile?.is_admin) {
    // Paid a moment ago and not unlocked yet: open it now rather than send them to the plans.
    const stripe = createStripeClient();
    const admin = createAdminClient();
    if (stripe && admin) hasAccess = await healAccess(stripe, admin, user.id, profile?.stripe_customer_id);
    if (!hasAccess) redirect("/tarifs");
  }

  return (
    <EspaceShell
      firstName={profile?.first_name ?? null}
      // A customer is created when the payment page opens: only members who paid have a subscription to manage.
      hasStripeSubscription={!!profile?.stripe_customer_id && hasAccess}
      isAdmin={!!profile?.is_admin}
    >
      {children}
    </EspaceShell>
  );
}
