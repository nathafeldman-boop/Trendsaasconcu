import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { FAILED_PAYMENT_COUPON, RELANCE_COUPON } from "@/lib/stripe/email-offer";
import { paywallRelanceEmail } from "@/lib/email/paywall-relance";
import { sendEmail } from "@/lib/email/send";
import { sendRenewalReminders } from "@/lib/stripe/renewal-reminders";

// Every 15 minutes (pg_cron, migrations 0047-0048): whoever reached the plans page in the
// last 48 h, left at least an hour ago and hasn't paid gets one email with
// -20 % for 48 h (a personal link per plan, Stripe opens with the discount).
// Once per person, ever: a row in email_offer_links marks it.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VALID_MS = 48 * 60 * 60 * 1000;

export async function GET() {
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Not configured" }, { status: 503 });

  const candidates = await Promise.all([findFailedPayers(admin), findCandidates(admin)])
    .then(([failed, left]) => {
      const ids = new Set(failed.map((c) => c.user_id));
      return [...failed, ...left.filter((c) => !ids.has(c.user_id))];
    })
    .catch((err: Error) => {
    console.error("paywall relance: candidates failed:", err.message);
    return null;
  });
  if (!candidates) return NextResponse.json({ error: "Candidates failed" }, { status: 500 });

  let sent = await sendCampaign(admin);
  // Members whose renewal was refused: once a day until they pay.
  const renewals = await sendRenewalReminders(admin).catch((err: Error) => {
    console.error("renewal reminders failed:", err.message);
    return 0;
  });
  for (const c of candidates) {
    const expiresAt = new Date(Date.now() + VALID_MS);
    const { data: link, error: linkError } = await admin
      .from("email_offer_links")
      .insert({ user_id: c.user_id, campaign: c.kind === "failed" ? "payment_failed" : "paywall_relance", coupon: c.kind === "failed" ? FAILED_PAYMENT_COUPON : RELANCE_COUPON, expires_at: expiresAt.toISOString() })
      .select("token")
      .single();
    if (linkError || !link) {
      console.error("paywall relance: link failed:", linkError?.message);
      continue;
    }
    const email = paywallRelanceEmail(c.first_name, link.token, expiresAt, c.kind);
    const ok = await sendEmail({ to: c.email, ...email, idempotencyKey: `${c.kind === "failed" ? "payment-failed" : "paywall-relance"}-${link.token}` });
    if (ok) sent++;
    else await admin.from("email_offer_links").delete().eq("token", link.token);
  }
  return NextResponse.json({ candidates: candidates.length, sent, renewals });
}

// A one-off -20 % email to a list picked by hand: one email_offer_links row per
// person, with campaign CAMPAIGN_TODO. Each run sends a part of them, at a pace
// Resend accepts, and marks each row once its email is out. Whoever paid in the
// meantime is skipped.
const CAMPAIGN_TODO = "relance_dec30_todo";
const CAMPAIGN_SENT = "relance_dec30";
const CAMPAIGN_PER_RUN = 200;
const CAMPAIGN_PER_SECOND = 7;

async function sendCampaign(admin: Admin) {
  const { data: links, error } = await admin
    .from("email_offer_links")
    .select("token, user_id, expires_at")
    .eq("campaign", CAMPAIGN_TODO)
    .gt("expires_at", new Date().toISOString())
    .limit(CAMPAIGN_PER_RUN);
  if (error || !links?.length) {
    if (error) console.error("campaign email: links failed:", error.message);
    return 0;
  }
  const { data: profiles, error: profilesError } = await admin
    .from("profiles")
    .select("id, email, first_name, has_access, is_admin")
    .in("id", links.map((l) => l.user_id));
  if (profilesError) {
    console.error("campaign email: profiles failed:", profilesError.message);
    return 0;
  }
  const byId = new Map((profiles ?? []).map((p) => [p.id as string, p]));
  let sent = 0;
  for (let i = 0; i < links.length; i += CAMPAIGN_PER_SECOND) {
    const pace = new Promise((resolve) => setTimeout(resolve, 1000));
    await Promise.all(
      links.slice(i, i + CAMPAIGN_PER_SECOND).map(async (link) => {
        const p = byId.get(link.user_id);
        if (!p?.email || p.has_access || p.is_admin) return;
        const email = paywallRelanceEmail(p.first_name, link.token, new Date(link.expires_at), "campaign");
        if (!(await sendEmail({ to: p.email, ...email, idempotencyKey: `campaign-${link.token}` }))) return;
        sent++;
        await admin.from("email_offer_links").update({ campaign: CAMPAIGN_SENT }).eq("token", link.token);
      })
    );
    await pace;
  }
  return sent;
}

type Admin = NonNullable<ReturnType<typeof createAdminClient>>;

/**
 * Signed-up visitors who reached the plans page in the last 48 h, did nothing
 * on the site for the last hour, haven't paid and never got a discount link.
 */
async function findCandidates(admin: Admin) {
  const now = Date.now();
  const since48h = new Date(now - VALID_MS).toISOString();
  const since1h = new Date(now - 60 * 60 * 1000).toISOString();

  const { data: reached, error } = await admin
    .from("events")
    .select("user_id")
    .not("user_id", "is", null)
    .gte("created_at", since48h)
    .or("name.eq.pricing_viewed,and(name.eq.onboarding_step,props->>step.eq.plans)")
    .limit(5000);
  if (error) throw new Error(error.message);
  const ids = [...new Set((reached ?? []).map((r) => r.user_id as string))];
  if (ids.length === 0) return [];

  const [{ data: recent, error: e1 }, { data: profiles, error: e2 }, { data: links, error: e3 }] = await Promise.all([
    admin.from("events").select("user_id").in("user_id", ids).gte("created_at", since1h).limit(5000),
    admin.from("profiles").select("id, email, first_name, has_access, is_admin, last_seen_at").in("id", ids),
    admin.from("email_offer_links").select("user_id").in("user_id", ids),
  ]);
  if (e1 || e2 || e3) throw new Error((e1 ?? e2 ?? e3)!.message);
  const active = new Set((recent ?? []).map((r) => r.user_id as string));
  const linked = new Set((links ?? []).map((r) => r.user_id as string));

  return (profiles ?? [])
    .filter(
      (p) =>
        p.email &&
        !p.has_access &&
        !p.is_admin &&
        !active.has(p.id) &&
        !linked.has(p.id) &&
        (!p.last_seen_at || p.last_seen_at < since1h)
    )
    .slice(0, 100)
    .map((p) => ({ user_id: p.id as string, email: p.email as string, first_name: (p.first_name as string | null) ?? null, kind: "left" as const }));
}

/** Refused as stolen or fraudulent: no discount to try again with. */
const FRAUD_REASONS = ["stolen_card", "lost_card", "pickup_card", "fraudulent"];

/**
 * A payment failed (card refused, not enough money, bank not validated)
 * 5 minutes to 24 h ago, and they still haven't paid: -30 % for 48 h, even to
 * someone holding a -20 % link. Not twice in 3 days. The 5 minutes let a second
 * card go through at the full price.
 */
async function findFailedPayers(admin: Admin) {
  const now = Date.now();
  const { data: failed, error } = await admin
    .from("events")
    .select("user_id, created_at, props")
    .eq("name", "payment_failed")
    .gte("created_at", new Date(now - 24 * 60 * 60 * 1000).toISOString())
    .lte("created_at", new Date(now - 5 * 60 * 1000).toISOString())
    .limit(1000);
  if (error) throw new Error(error.message);
  const ids = [...new Set((failed ?? []).filter((r) => !FRAUD_REASONS.includes(String((r.props as { reason?: string } | null)?.reason))).map((r) => r.user_id as string).filter(Boolean))];
  if (ids.length === 0) return [];

  const [{ data: profiles, error: e1 }, { data: links, error: e2 }] = await Promise.all([
    admin.from("profiles").select("id, email, first_name, has_access, is_admin, stripe_subscription_id").in("id", ids),
    admin.from("email_offer_links").select("user_id, created_at, expires_at").eq("coupon", FAILED_PAYMENT_COUPON).in("user_id", ids),
  ]);
  if (e1 || e2) throw new Error((e1 ?? e2)!.message);
  const recent = new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString();
  const nowIso = new Date(now).toISOString();
  const covered = new Set((links ?? []).filter((l) => l.expires_at > nowIso || l.created_at > recent).map((l) => l.user_id as string));

  return (profiles ?? [])
    // A failed renewal: Stripe retries it on the subscription they already
    // have, and the link would open a second one.
    .filter((p) => p.email && !p.has_access && !p.is_admin && !p.stripe_subscription_id && !covered.has(p.id))
    .map((p) => ({ user_id: p.id as string, email: p.email as string, first_name: (p.first_name as string | null) ?? null, kind: "failed" as const }));
}
