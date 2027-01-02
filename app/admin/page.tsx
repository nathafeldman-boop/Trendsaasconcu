import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { loadJourneys } from "@/lib/admin/load";
import { createStripeClient } from "@/lib/stripe/client";
import { computeChurn, ourSubscriptions, splitMrr } from "@/lib/stripe/churn";
import { PROJECT_KIND } from "@/lib/projects/offers";
import { ChurnCard } from "@/components/admin/churn-card";
import { HostedSites, type HostedRow } from "@/components/admin/hosted-sites";
import { hostedUrl, hostingReady } from "@/lib/hosting/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { AdminPanel, type DailyFunnel } from "@/components/admin/admin-panel";
import { AnalyticsDashboard, type Analytics, type FeedEvent } from "@/components/admin/analytics-dashboard";

export const metadata: Metadata = {
  title: "Admin — SaaSFounder",
  robots: { index: false, follow: false },
};

async function getHostedSites(): Promise<HostedRow[]> {
  const admin = createAdminClient();
  if (!admin || !hostingReady()) return [];
  const { data } = await admin.from("hosted_sites").select("id, user_id, slug, published_at, suspended_at").not("published_at", "is", null).order("published_at", { ascending: false }).limit(200);
  if (!data?.length) return [];
  const ids = [...new Set(data.map((s) => s.user_id as string))];
  const { data: people } = await admin.from("profiles").select("id, email").in("id", ids);
  const emails = new Map((people ?? []).map((p) => [p.id as string, p.email as string | null]));
  return data.map((s) => ({ id: s.id, url: hostedUrl(s.slug), email: emails.get(s.user_id) ?? "", publishedAt: s.published_at, suspended: Boolean(s.suspended_at) }));
}

function dayRange(daysAgo: number) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - daysAgo);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

async function getPlatformRevenue() {
  const stripe = createStripeClient();
  if (!stripe) return { connected: false as const };

  try {
    // The Stripe account is shared with other apps (Stageio...): only what
    // is billed for a SaaSFounder product counts here.
    const [{ productIds: ours, subscriptions }, invoices, charges] = await Promise.all([
      ourSubscriptions(stripe),
      stripe.invoices.list({ status: "paid", limit: 100 }),
      stripe.charges.list({ limit: 100 }),
    ]);
    const productId = (p: string | { id: string } | null | undefined) => (typeof p === "string" ? p : p?.id);

    const { currency, ...split } = splitMrr(subscriptions);

    // Subscription payments come as invoices; one-time payments (lifetime)
    // carry a "SaaSFounder · …" description on their charge.
    const fromInvoices = invoices.data
      .filter((inv) => inv.lines.data.some((l) => ours.has(productId(l.pricing?.price_details?.product) ?? "")))
      .map((inv) => ({
        id: inv.id ?? inv.number ?? "",
        amount: inv.amount_paid / 100,
        currency: inv.currency,
        email: inv.customer_email ?? null,
        status: "succeeded",
        created: inv.status_transitions?.paid_at ?? inv.created,
      }));
    const oneTime = charges.data
      .filter((c) => /^saas\s*founder/i.test(c.description ?? ""))
      .map((c) => ({
        id: c.id,
        amount: c.amount / 100,
        currency: c.currency,
        email: c.billing_details?.email ?? c.receipt_email ?? null,
        status: c.status as string,
        created: c.created,
      }));

    return {
      connected: true as const,
      mrr: split,
      currency,
      // The second project is an option: dropping it isn't losing a customer.
      churn: computeChurn(subscriptions.filter((s) => s.metadata?.kind !== PROJECT_KIND)),
      recentCharges: [...fromInvoices, ...oneTime].sort((a, b) => b.created - a.created).slice(0, 10),
    };
  } catch {
    return { connected: true as const, error: "stripe_error" as const };
  }
}

/** Accounts created in each window, and how many of them have paid. */
function conversionWindows(journeys: { created_at: string; keys: string[] }[]) {
  const now = Date.now();
  return [1, 7, 30, 90].map((d) => {
    const cohort = journeys.filter((j) => new Date(j.created_at).getTime() >= now - d * 86_400_000);
    const paid = cohort.filter((j) => j.keys.includes("payment_completed")).length;
    return { label: d === 1 ? "24 h" : d === 90 ? "90 j" : `${d} j`, signups: cohort.length, paid };
  });
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const supabase = await createClient();
  if (!supabase) return null;

  const requested = Number((await searchParams).p);
  const period = [7, 30, 90].includes(requested) ? requested : 30;

  const today = dayRange(0);
  const yesterday = dayRange(1);
  const dayBefore = dayRange(2);
  const onlineSince = new Date();
  onlineSince.setMinutes(onlineSince.getMinutes() - 5);

  const [todayCount, yesterdayCount, dayBeforeCount, online, codes, users, platformRevenue, analytics, recent, daily, hosted] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .gte("created_at", today.start)
        .lt("created_at", today.end),
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .gte("created_at", yesterday.start)
        .lt("created_at", yesterday.end),
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .gte("created_at", dayBefore.start)
        .lt("created_at", dayBefore.end),
      supabase
        .from("profiles")
        .select("id, first_name, email, current_path, last_seen_at")
        .gte("last_seen_at", onlineSince.toISOString())
        .order("last_seen_at", { ascending: false }),
      supabase
        .from("access_codes")
        .select("id, code, label, max_uses, uses_count, revoked, grants_admin, created_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("profiles")
        .select("id, email, first_name, is_admin, has_access, plan, current_path, created_at, last_seen_at")
        .order("created_at", { ascending: false })
        .limit(200),
      getPlatformRevenue(),
      supabase.rpc("admin_analytics", { p_days: period }),
      supabase
        .from("events")
        .select("id, created_at, name, path, props, user_id, anon_id, source, device, country")
        .order("created_at", { ascending: false })
        .limit(40),
      supabase.rpc("admin_daily_funnel", { p_days: 14 }),
      getHostedSites(),
    ]);

  if (analytics.error) console.error("admin_analytics failed:", analytics.error.message);
  if (daily.error) console.error("admin_daily_funnel failed:", daily.error.message);

  // Names for the live feed: the 200 latest accounts cover nearly every
  // event; anyone older shows as "Compte".
  const names = new Map((users.data ?? []).map((u) => [u.id, u.first_name || u.email || "Compte"]));
  const feed: FeedEvent[] = (recent.data ?? []).map((e) => ({
    ...e,
    props: (e.props ?? null) as Record<string, unknown> | null,
    who: e.user_id ? (names.get(e.user_id) ?? null) : null,
  }));

  // Sign-up → paying, the number that matters most: accounts created in the
  // window that have paid since.
  const { journeys } = await loadJourneys(90);
  const conv = conversionWindows(journeys);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-6 sm:px-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-semibold text-ink">Admin</h1>
      </div>
      <p className="mt-1 font-body text-ink-muted">Le parcours de tes visiteurs, tes revenus et la gestion des accès.</p>
      <section className="mt-6 rounded-[20px] border-2 border-accent/50 bg-accent/[0.06] p-5">
        <h2 className="font-display text-[20px] font-semibold text-ink">Taux de conversion inscrit → payant</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {conv.map((c) => (
            <div key={c.label} className="rounded-[14px] bg-canvas/60 p-4">
              <p className="font-body text-[12px] text-ink-faint">{c.label}</p>
              <p className="mt-1 font-display text-[30px] font-semibold tabular-nums text-accent">
                {c.signups ? `${((c.paid / c.signups) * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %` : "—"}
              </p>
              <p className="font-body text-[12px] text-ink-muted">
                {c.paid} payant{c.paid > 1 ? "s" : ""} / {c.signups} inscrit{c.signups > 1 ? "s" : ""}
              </p>
            </div>
          ))}
        </div>
      </section>
      {"churn" in platformRevenue && platformRevenue.churn && <ChurnCard churn={platformRevenue.churn} />}
      {hosted.length > 0 && <div className="mt-6"><HostedSites rows={hosted} /></div>}
      <div className="mt-8">
        <AnalyticsDashboard period={period} data={(analytics.data as Analytics | null) ?? null} feed={feed} />
      </div>
      <AdminPanel
        stats={{
          today: todayCount.count ?? 0,
          yesterday: yesterdayCount.count ?? 0,
          dayBefore: dayBeforeCount.count ?? 0,
        }}
        daily={(daily.data as DailyFunnel[] | null) ?? []}
        online={online.data ?? []}
        codes={codes.data ?? []}
        users={users.data ?? []}
        platformRevenue={platformRevenue}
      />
    </div>
  );
}
