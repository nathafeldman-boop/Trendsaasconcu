import { createAdminClient } from "@/lib/supabase/admin";
import { euros, planFor } from "@/lib/stripe/plans";

// The -20 % email offer (Dec 2026): each recipient gets links carrying their
// own random token (table email_offer_links, migration 0046), valid 48 h.
// A click opens Stripe with the discount already applied; after paying they
// come back signed in, with access unlocked.

/** The Stripe coupons (-20 %, first payment): the Dec 13 email, and the automatic paywall reminder (no end date: each link lasts 48 h). */
export const EMAIL_OFFER_COUPON = "SF_EMAIL20_DEC13";
export const RELANCE_COUPON = "SF_RELANCE20";
/** -30 %, no end date: New Year by hand, then every refused payment (app/api/checkout/relance). */
export const NEW_YEAR_COUPON = "SF_NOUVELAN30";
export const FAILED_PAYMENT_COUPON = NEW_YEAR_COUPON;
/** What the coupon takes off, for the text on the payment page. */
export function couponPercent(coupon: string) {
  return coupon === NEW_YEAR_COUPON ? 30 : 20;
}
export const EMAIL_OFFER_PLANS = ["weekly", "monthly", "quarterly", "lifetime"] as const;

/** What a plan costs through the link: the welcome price minus the coupon. */
export function emailOfferPrice(id: (typeof EMAIL_OFFER_PLANS)[number], percent = 20) {
  const plan = planFor(id, "launch");
  return { label: plan.label, before: plan.price, now: euros(Math.round((plan.amountCents * (100 - percent)) / 100)) };
}

/** The account a token was issued for, if it exists and hasn't expired. */
export async function readOfferToken(token: string | null): Promise<{ userId: string; expiresAt: number; coupon: string } | null> {
  if (!token || !/^[0-9a-f-]{36}$/i.test(token)) return null;
  const admin = createAdminClient();
  if (!admin) return null;
  const { data } = await admin.from("email_offer_links").select("user_id, expires_at, coupon").eq("token", token).maybeSingle();
  if (!data) return null;
  const expiresAt = Date.parse(data.expires_at);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) return null;
  return { userId: data.user_id, expiresAt, coupon: data.coupon ?? EMAIL_OFFER_COUPON };
}
