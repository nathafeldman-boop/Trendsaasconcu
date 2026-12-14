import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { RELANCE_COUPON } from "@/lib/stripe/email-offer";
import { paywallRelanceEmail } from "@/lib/email/paywall-relance";
import { sendEmail } from "@/lib/email/send";

// Every hour at :15 (pg_cron, migration 0047): whoever reached the plans page in the
// last 48 h, left at least an hour ago and hasn't paid gets one email with
// -20 % for 48 h (a personal link per plan, Stripe opens with the discount).
// Once per person, ever: a row in email_offer_links marks it.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VALID_MS = 48 * 60 * 60 * 1000;

export async function GET() {
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Not configured" }, { status: 503 });

  const candidates = await findCandidates(admin).catch((err: Error) => {
    console.error("paywall relance: candidates failed:", err.message);
    return null;
  });
  if (!candidates) return NextResponse.json({ error: "Candidates failed" }, { status: 500 });

  let sent = 0;
  for (const c of candidates) {
    const expiresAt = new Date(Date.now() + VALID_MS);
    const { data: link, error: linkError } = await admin
      .from("email_offer_links")
      .insert({ user_id: c.user_id, campaign: "paywall_relance", coupon: RELANCE_COUPON, expires_at: expiresAt.toISOString() })
      .select("token")
      .single();
    if (linkError || !link) {
      console.error("paywall relance: link failed:", linkError?.message);
      continue;
    }
    const email = paywallRelanceEmail(c.first_name, link.token, expiresAt);
    const ok = await sendEmail({ to: c.email, ...email, idempotencyKey: `paywall-relance-${c.user_id}` });
    if (ok) sent++;
    else await admin.from("email_offer_links").delete().eq("token", link.token);
  }
  return NextResponse.json({ candidates: candidates.length, sent });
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
    .map((p) => ({ user_id: p.id as string, email: p.email as string, first_name: (p.first_name as string | null) ?? null }));
}
