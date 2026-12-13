import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { RELANCE_COUPON } from "@/lib/stripe/email-offer";
import { paywallRelanceEmail } from "@/lib/email/paywall-relance";
import { sendEmail } from "@/lib/email/send";

// Every hour (pg_cron, migration 0047): whoever reached the plans page in the
// last 48 h, left at least an hour ago and hasn't paid gets one email with
// -20 % for 48 h (a personal link per plan, Stripe opens with the discount).
// Once per person, ever: a row in email_offer_links marks it.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const VALID_MS = 48 * 60 * 60 * 1000;

export async function GET() {
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Not configured" }, { status: 503 });

  const { data: candidates, error } = await admin.rpc("paywall_relance_candidates");
  if (error) {
    console.error("paywall relance: candidates failed:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let sent = 0;
  for (const c of (candidates ?? []) as { user_id: string; email: string; first_name: string | null }[]) {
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
  return NextResponse.json({ candidates: candidates?.length ?? 0, sent });
}
