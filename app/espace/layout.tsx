import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createStripeClient } from "@/lib/stripe/client";
import { healAccess } from "@/lib/stripe/heal-access";
import { hasFeature, type Feature } from "@/lib/stripe/plans";
import { projectName } from "@/lib/projects/server";
import type { DayRow } from "@/lib/espace/day";
import { EspaceShell } from "@/components/espace/espace-shell";
import type { TeamMessageData } from "@/components/espace/team-message";

export const metadata: Metadata = {
  title: "Ton espace — SaaSFounder",
  robots: { index: false, follow: false },
};

// Always re-check the session server-side — never cache an auth decision.
export const dynamic = "force-dynamic";

const TAB_FEATURES: [href: string, feature: Feature][] = [["/espace/lancement", "launch"], ["/espace/coach", "coach"], ["/espace/revenus", "revenue"], ["/espace/visiteurs", "stats"], ["/espace/marketing", "marketing"]];

/** The open project's name, and what « Le point du jour » needs. */
async function loadExtras(userId: string, profile: { first_name: string | null; plan: string | null; is_admin: boolean | null } | null) {
  const admin = createAdminClient();
  if (!admin) return null;
  const [builder, second, site, stripe, days, message] = await Promise.all([
    admin.from("builder_progress").select("idea_text, guide_plan, guide_choices, mvp_launched").eq("user_id", userId).maybeSingle(),
    admin.from("second_projects").select("user_id").eq("user_id", userId).maybeSingle(),
    admin.from("member_sites").select("report").eq("user_id", userId).maybeSingle(),
    admin.from("stripe_connections").select("user_id").eq("user_id", userId).maybeSingle(),
    admin.from("daily_checkins").select("day, goal, revenue, views, habits").eq("user_id", userId).order("day", { ascending: false }).limit(10),
    admin.from("member_messages").select("id, title, body, steps, from_assistant").eq("user_id", userId).is("read_at", null).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const b = builder.data;
  const online = Boolean((site.data?.report as { reachable?: boolean } | null)?.reachable);
  const can = (feature: Feature) => Boolean(profile?.is_admin) || hasFeature(profile?.plan, feature);
  const price = Number((b?.guide_choices as { price?: unknown } | null)?.price ?? (b?.guide_plan as { plan?: { price?: unknown } } | null)?.plan?.price);
  return {
    message: (message.data as TeamMessageData | null) ?? null,
    project: { name: projectName(b), second: Boolean(second.data) },
    day: {
      userId,
      firstName: profile?.first_name ?? null,
      // No daily numbers to ask before a site of theirs opens.
      launched: Boolean(b?.mvp_launched) && online,
      price: Number.isFinite(price) && price > 0 ? price : 19,
      hasSite: online,
      needsStripe: !stripe.data && can("revenue"),
      hasCoach: can("coach"),
      hasStats: can("stats"),
      // Unreadable days: better to ask nothing than to start over.
      rows: (days.data ?? []) as DayRow[],
      ...(days.error ? { launched: false } : {}),
    },
  };
}

export default async function EspaceLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await getAuth();
  if (!supabase || !user) redirect("/connexion");

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name, has_access, is_admin, plan, stripe_customer_id")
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

  const extras = await loadExtras(user.id, profile);

  return (
    <EspaceShell
      project={extras?.project}
      // One thing at a time: the daily questions wait until the team's message is closed.
      day={extras?.message ? undefined : extras?.day}
      message={extras?.message ?? null}
      hasCoach={Boolean(profile?.is_admin) || hasFeature(profile?.plan, "coach")}
      locked={TAB_FEATURES.filter(([, feature]) => !profile?.is_admin && !hasFeature(profile?.plan, feature)).map(([href]) => href)}
      firstName={profile?.first_name ?? null}
      // A customer is created when the payment page opens: only members who paid have a subscription to manage.
      hasStripeSubscription={!!profile?.stripe_customer_id && hasAccess}
      isAdmin={!!profile?.is_admin}
    >
      {children}
    </EspaceShell>
  );
}
