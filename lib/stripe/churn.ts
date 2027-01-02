import type Stripe from "stripe";
import { computeMrr } from "@/lib/stripe/mrr";

// Churn from a list of Stripe subscriptions, counted per customer. Someone is
// lost the day their subscription ended, or the day a renewal was refused
// (they no longer have access until they pay). A cancellation that is only
// scheduled isn't a loss yet: it's shown apart, while there's time to act.

/** Every SaaSFounder plan subscription, whatever its status, from the Stripe account we share with other apps. */
export async function ourSubscriptions(stripe: Stripe) {
  const ours = new Set<string>();
  for await (const p of stripe.products.list({ limit: 100 })) if (/saas\s*founder/i.test(p.name)) ours.add(p.id);
  const subs: Stripe.Subscription[] = [];
  for await (const s of stripe.subscriptions.list({ status: "all", limit: 100 })) {
    const mine = s.items.data.some((i) => ours.has(typeof i.price.product === "string" ? i.price.product : i.price.product.id));
    if (mine) subs.push(s);
  }
  return { productIds: ours, subscriptions: subs };
}

const DAY = 24 * 60 * 60;

export type ChurnWindow = {
  days: number;
  /** Customers subscribed at some point in the window. */
  base: number;
  lost: number;
  canceled: number;
  unpaid: number;
  /** 0–100, null without any customer. */
  rate: number | null;
};

export type Churn = {
  /** Customers subscribed now. */
  active: number;
  windows: ChurnWindow[];
  /** Still subscribed, already cancelled for the end of the period. */
  leaving: number;
  leavingMrr: number;
  /** Renewal refused, can still be won back. */
  unpaid: number;
  /** What really comes back every month: see splitMrr. */
  mrr: number;
  currency: string;
  /** Reasons given when cancelling, most frequent first. */
  reasons: { reason: string; n: number }[];
};

const REASONS: Record<string, string> = {
  too_expensive: "Trop cher",
  missing_features: "Il manque des fonctions",
  switched_service: "Parti ailleurs",
  unused: "Ne s'en sert pas",
  customer_service: "Service client",
  too_complex: "Trop compliqué",
  low_quality: "Qualité",
  other: "Autre raison",
};

const isLive = (s: Stripe.Subscription) => s.status === "active" || s.status === "trialing";
const isUnpaid = (s: Stripe.Subscription) => s.status === "past_due" || s.status === "unpaid";
const isLeaving = (s: Stripe.Subscription) => isLive(s) && Boolean(s.cancel_at_period_end || s.cancel_at);

/**
 * The MRR that will really be charged again, apart from what is already on its
 * way out (cancelled, access until the end of the period) and from free periods.
 */
export function splitMrr(subscriptions: Stripe.Subscription[]) {
  const live = subscriptions.filter(isLive);
  const group = (subs: Stripe.Subscription[]) => ({ count: subs.length, mrr: computeMrr(subs).mrr });
  return {
    real: group(live.filter((s) => s.status === "active" && !isLeaving(s))),
    leaving: group(live.filter(isLeaving)),
    offered: group(live.filter((s) => s.status === "trialing" && !isLeaving(s))),
    currency: computeMrr(live).currency,
  };
}

/** When a subscription was lost (seconds); null while it runs. */
function lostAt(s: Stripe.Subscription) {
  if (s.status === "canceled") return s.ended_at ?? s.canceled_at ?? s.created;
  // The period that wasn't paid started on the day of the refusal.
  if (isUnpaid(s)) return s.items.data[0]?.current_period_start ?? s.created;
  return null;
}

/** Ended because nobody paid, rather than by choice. */
const notPaid = (s: Stripe.Subscription) => isUnpaid(s) || s.cancellation_details?.reason === "payment_failed";

export function computeChurn(subscriptions: Stripe.Subscription[], now = Math.floor(Date.now() / 1000), days = [7, 30, 90]): Churn {
  // "incomplete": the first payment never went through, never a customer.
  const subs = subscriptions.filter((s) => isLive(s) || isUnpaid(s) || s.status === "canceled");
  const byCustomer = new Map<string, Stripe.Subscription[]>();
  for (const s of subs) {
    const id = typeof s.customer === "string" ? s.customer : s.customer.id;
    byCustomer.set(id, [...(byCustomer.get(id) ?? []), s]);
  }
  // One line per customer: someone who came back or changed plan isn't lost.
  const customers = [...byCustomer.values()].map((list) => {
    const live = list.some(isLive);
    const last = list.reduce((a, b) => ((lostAt(b) ?? Infinity) > (lostAt(a) ?? Infinity) ? b : a));
    return { live, lost: live ? null : lostAt(last), last, leaving: live && list.filter(isLive).every(isLeaving) };
  });

  const windows = days.map((d) => {
    const start = now - d * DAY;
    const base = customers.filter((c) => c.lost === null || c.lost >= start);
    const lost = base.filter((c) => c.lost !== null);
    const unpaid = lost.filter((c) => notPaid(c.last)).length;
    return {
      days: d,
      base: base.length,
      lost: lost.length,
      canceled: lost.length - unpaid,
      unpaid,
      rate: base.length ? Math.round((lost.length / base.length) * 1000) / 10 : null,
    };
  });

  const split = splitMrr(subs);
  const reasons = new Map<string, number>();
  for (const s of subs) {
    const feedback = s.cancellation_details?.feedback;
    if (feedback) reasons.set(feedback, (reasons.get(feedback) ?? 0) + 1);
  }

  return {
    active: customers.filter((c) => c.live).length,
    windows,
    leaving: customers.filter((c) => c.leaving).length,
    leavingMrr: split.leaving.mrr,
    unpaid: customers.filter((c) => !c.live && isUnpaid(c.last)).length,
    mrr: split.real.mrr,
    currency: split.currency,
    reasons: [...reasons].map(([reason, n]) => ({ reason: REASONS[reason] ?? reason, n })).sort((a, b) => b.n - a.n),
  };
}
