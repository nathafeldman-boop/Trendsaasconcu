import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createStripeClient } from "@/lib/stripe/client";
import { readSubscription, unpaidRenewal } from "@/lib/stripe/renewal-reminders";
import { logEvent } from "@/lib/analytics/server";

// The links in the refused-renewal emails. ?t=<token> opens Stripe's page for
// the missed payment (paying it reactivates the same subscription, never a
// second one); &stop=1 ends the reminders.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const to = (path: string) => NextResponse.redirect(new URL(path, url.origin), 303);
  const token = url.searchParams.get("t") ?? "";
  const admin = createAdminClient();
  if (!admin || !/^[0-9a-f-]{36}$/i.test(token)) return to("/tarifs");
  const { data: row } = await admin.from("renewal_reminders").select("user_id, subscription_id").eq("token", token).maybeSingle();
  if (!row) return to("/tarifs");

  if (url.searchParams.get("stop")) {
    const { error } = await admin.from("renewal_reminders").update({ stopped_at: new Date().toISOString() }).eq("token", token);
    const message = error ? "Ça n'a pas marché. Réessaie dans un instant." : "C'est noté : tu ne recevras plus ces rappels.";
    return new NextResponse(
      `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Rappels</title><body style="font-family:system-ui;max-width:480px;margin:60px auto;padding:0 20px;line-height:1.5"><p>${message}</p></body>`,
      { headers: { "content-type": "text/html; charset=utf-8" } }
    );
  }

  const stripe = createStripeClient();
  if (!stripe) return to("/tarifs");
  await logEvent({ name: "renewal_reminder_click", user_id: row.user_id });
  try {
    const sub = await readSubscription(stripe, row.subscription_id);
    if (sub.status === "active" || sub.status === "trialing") return to("/espace");
    const payUrl = unpaidRenewal(sub)?.payUrl;
    return payUrl ? NextResponse.redirect(payUrl, 303) : to("/tarifs");
  } catch (err) {
    console.error("renewal link failed:", err instanceof Error ? err.message : err);
    return to("/tarifs");
  }
}
