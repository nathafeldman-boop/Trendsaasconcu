import type Stripe from "stripe";
import type { createAdminClient } from "@/lib/supabase/admin";
import { createStripeClient } from "@/lib/stripe/client";
import { logEvent } from "@/lib/analytics/server";
import { renewalReminderEmail } from "@/lib/email/renewal-reminder";
import { sendEmail } from "@/lib/email/send";
import { parisDay } from "@/lib/creators/program";

// A renewal refused by the bank locks the member's space (webhook:
// subscription no longer active). They get one email a day, from 10:00 Paris,
// until they pay, use the stop link, or MAX_REMINDERS have gone out. Never to
// someone who cancelled: that is their choice, not a refused card.

type Admin = NonNullable<ReturnType<typeof createAdminClient>>;

export const MAX_REMINDERS = 14;
const FROM_HOUR = 10;

export type Unpaid = {
  /** Where to pay the missed renewal; null once Stripe ended the subscription. */
  payUrl: string | null;
  amountCents: number;
};

/** What a subscription still owes after a refused renewal; null when nothing is wrong or the member cancelled. */
export function unpaidRenewal(sub: Stripe.Subscription): Unpaid | null {
  const invoice = typeof sub.latest_invoice === "object" ? sub.latest_invoice : null;
  if (!invoice || invoice.billing_reason !== "subscription_cycle" || invoice.amount_remaining <= 0) return null;
  if (sub.status === "past_due" || sub.status === "unpaid") {
    if (sub.cancel_at_period_end || sub.cancel_at) return null;
    return invoice.status === "open" && invoice.hosted_invoice_url ? { payUrl: invoice.hosted_invoice_url, amountCents: invoice.amount_remaining } : null;
  }
  if (sub.status === "canceled" && sub.cancellation_details?.reason === "payment_failed") return { payUrl: null, amountCents: invoice.amount_remaining };
  return null;
}

export async function readSubscription(stripe: Stripe, id: string) {
  return stripe.subscriptions.retrieve(id, { expand: ["latest_invoice"] });
}

export async function sendRenewalReminders(admin: Admin, now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false }).format(now));
  const stripe = createStripeClient();
  if (!stripe || hour < FROM_HOUR) return 0;
  const today = parisDay(now);

  const { data: members, error } = await admin
    .from("profiles")
    .select("id, email, first_name, stripe_subscription_id")
    .eq("has_access", false)
    .eq("is_admin", false)
    .not("stripe_subscription_id", "is", null)
    .not("email", "is", null);
  if (error) throw new Error(error.message);
  if (!members?.length) return 0;
  const { data: rows, error: rowsError } = await admin.from("renewal_reminders").select("*").in("user_id", members.map((m) => m.id));
  if (rowsError) throw new Error(rowsError.message);
  const byUser = new Map((rows ?? []).map((r) => [r.user_id as string, r]));

  let sent = 0;
  for (const m of members) {
    const row = byUser.get(m.id);
    const same = row?.subscription_id === m.stripe_subscription_id;
    if (same && (row.checked_on === today || row.stopped_at || row.sent_count >= MAX_REMINDERS)) continue;
    try {
      const unpaid = unpaidRenewal(await readSubscription(stripe, m.stripe_subscription_id));
      // Marked before sending: two runs at once can't email twice, and Stripe is asked once a day.
      const count = (same ? row.sent_count : 0) + (unpaid ? 1 : 0);
      const { data: saved, error: saveError } = await admin
        .from("renewal_reminders")
        .upsert({
          user_id: m.id,
          subscription_id: m.stripe_subscription_id,
          checked_on: today,
          sent_count: count,
          ...(same ? {} : { stopped_at: null }),
          ...(unpaid ? { last_sent_at: now.toISOString() } : {}),
        })
        .select("token")
        .single();
      if (saveError || !saved) throw new Error(saveError?.message ?? "not saved");
      if (!unpaid) continue;
      const email = renewalReminderEmail({ firstName: m.first_name, token: saved.token, amountCents: unpaid.amountCents, ended: !unpaid.payUrl, count });
      if (await sendEmail({ to: m.email, ...email, idempotencyKey: `renewal-${m.id}-${today}` })) {
        sent++;
        await logEvent({ name: "renewal_reminder_sent", user_id: m.id, props: { count, amount: unpaid.amountCents / 100 } });
      } else {
        // Not sent: the next run tries again.
        await admin.from("renewal_reminders").update({ checked_on: null, sent_count: count - 1 }).eq("user_id", m.id);
      }
    } catch (err) {
      console.error("renewal reminder failed:", err instanceof Error ? err.message : err);
    }
  }
  return sent;
}
