import type Stripe from "stripe";
import type { createAdminClient } from "@/lib/supabase/admin";
import { grantAccessFromCheckout, isPaidCheckout } from "@/lib/stripe/grant-access";
import { isPlanId } from "@/lib/stripe/plans";

type AdminClient = NonNullable<ReturnType<typeof createAdminClient>>;

const LOOK_BACK_S = 48 * 60 * 60;

/**
 * For someone signed in without access who may just have paid: they came back
 * before Stripe's webhook landed, or without going through the success page.
 * Looks for a paid SaaSFounder session of theirs in the last 48 hours that is
 * still running (not cancelled, not refunded) and opens the access.
 */
export async function healAccess(stripe: Stripe, admin: AdminClient, userId: string, customer: string | null | undefined) {
  if (!customer) return false;
  try {
    const sessions = await stripe.checkout.sessions.list({
      customer,
      limit: 20,
      created: { gte: Math.floor(Date.now() / 1000) - LOOK_BACK_S },
      expand: ["data.subscription", "data.payment_intent.latest_charge"],
    });
    const paid = sessions.data.find((session) => {
      const buyer = session.client_reference_id ?? session.metadata?.user_id;
      if (buyer !== userId || !isPlanId(session.metadata?.plan) || !isPaidCheckout(session)) return false;
      if (session.mode === "subscription") {
        const status = (session.subscription as Stripe.Subscription | null)?.status;
        return status === "active" || status === "trialing";
      }
      const charge = (session.payment_intent as Stripe.PaymentIntent | null)?.latest_charge as Stripe.Charge | null | undefined;
      return Boolean(charge && !charge.refunded && !charge.disputed);
    });
    if (!paid) return false;
    const { error } = await grantAccessFromCheckout(admin, paid);
    if (error) {
      console.error("healAccess: grant failed:", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("healAccess: lookup failed:", err instanceof Error ? err.message : err);
    return false;
  }
}
