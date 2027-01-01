import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { createStripeClient } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { grantAccessFromCheckout, isPaidCheckout } from "@/lib/stripe/grant-access";
import { isPlanId } from "@/lib/stripe/plans";
import { logEvent } from "@/lib/analytics/server";
import { sendCheckoutReminder } from "@/lib/email/checkout-reminder";
import { grantSecondProject, isProjectSession, stopSecondProject, syncSecondProject } from "@/lib/projects/server";
import { grantCoachPack, isCoachPackSession } from "@/lib/coach/server";
import { PROJECT_KIND } from "@/lib/projects/offers";

export async function POST(request: Request) {
  const stripe = createStripeClient();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !webhookSecret) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    if (!signature) throw new Error("Missing signature");
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }

  // A failed profile update must not return 200 — that tells Stripe the
  // event was handled and stops its retries, silently leaving has_access
  // stale (e.g. someone paid but never got unlocked).
  // The Stripe account is shared with other sites: their sessions (no
  // SaaSFounder plan in the metadata) are acknowledged and left alone.
  const ours = (session: Stripe.Checkout.Session) => isPlanId(session.metadata?.plan);

  // Paid now (card) or later (bank debit: async_payment_succeeded). A session
  // completed but still unpaid unlocks nothing until its payment lands.
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    // The second SaaS, on top of the plan: never touches the plan itself.
    if (isProjectSession(session) && isPaidCheckout(session)) {
      const { error } = await grantSecondProject(admin, session);
      if (error) {
        console.error("Failed to open the second project:", error);
        return NextResponse.json({ error: "Update failed" }, { status: 500 });
      }
      await logEvent({
        name: "second_project_paid",
        user_id: session.client_reference_id,
        props: { offer: session.metadata?.offer ?? null, amount: (session.amount_total ?? 0) / 100, currency: session.currency },
      });
      return NextResponse.json({ received: true });
    }
    // Extra coach questions: same, the plan is left alone.
    if (isCoachPackSession(session)) {
      const { error } = await grantCoachPack(admin, session);
      if (error) {
        console.error("Failed to add the coach questions:", error);
        return NextResponse.json({ error: "Update failed" }, { status: 500 });
      }
      return NextResponse.json({ received: true });
    }
    if (!ours(session) || !isPaidCheckout(session)) return NextResponse.json({ received: true });
    const { error } = await grantAccessFromCheckout(admin, session);
    if (error) {
      console.error("Failed to grant access after checkout:", error);
      return NextResponse.json({ error: "Update failed" }, { status: 500 });
    }
    await logEvent({
      name: "payment_completed",
      user_id: session.client_reference_id ?? session.metadata?.user_id ?? null,
      props: {
        plan: session.metadata?.plan ?? null,
        amount: (session.amount_total ?? 0) / 100,
        currency: session.currency,
        discount: (session.total_details?.amount_discount ?? 0) / 100,
        // Paid through the link of a reminder email.
        recovered: !!session.recovered_from,
      },
    });
  }

  // Left Checkout without paying. A failed email isn't worth Stripe's
  // retries: it's logged, and the event acknowledged.
  if (event.type === "checkout.session.expired") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (!ours(session)) return NextResponse.json({ received: true });
    await sendCheckoutReminder(admin, session, new URL(request.url).origin).catch((err) =>
      console.error("Checkout reminder failed:", err)
    );
  }

  // A card refused (or a bank that didn't validate): logged for the -30 %
  // email that app/api/checkout/relance sends minutes later if they still
  // haven't paid. Only SaaSFounder customers (the account is shared).
  if (event.type === "payment_intent.payment_failed") {
    const intent = event.data.object as Stripe.PaymentIntent;
    const customer = typeof intent.customer === "string" ? intent.customer : (intent.customer?.id ?? null);
    let userId = typeof intent.metadata?.user_id === "string" ? intent.metadata.user_id : null;
    if (!userId && customer) {
      const { data: profile } = await admin.from("profiles").select("id").eq("stripe_customer_id", customer).maybeSingle();
      userId = profile?.id ?? null;
    }
    if (userId) {
      await logEvent({
        name: "payment_failed",
        user_id: userId,
        props: { amount: (intent.amount ?? 0) / 100, reason: intent.last_payment_error?.decline_code ?? intent.last_payment_error?.code ?? null },
      });
    }
  }

  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const subscription = event.data.object as Stripe.Subscription;
    if (subscription.metadata?.kind === PROJECT_KIND) {
      const { error } = await syncSecondProject(admin, subscription);
      if (error) {
        console.error("Failed to sync the second project:", error);
        return NextResponse.json({ error: "Update failed" }, { status: 500 });
      }
      return NextResponse.json({ received: true });
    }
    const active = subscription.status === "active" || subscription.status === "trialing";
    const { error } = await admin
      .from("profiles")
      .update({ has_access: active })
      .eq("stripe_subscription_id", subscription.id);
    if (error) {
      console.error("Failed to sync subscription status:", error);
      return NextResponse.json({ error: "Update failed" }, { status: 500 });
    }
    if (event.type === "customer.subscription.deleted") {
      const { data: profile } = await admin
        .from("profiles")
        .select("id")
        .eq("stripe_subscription_id", subscription.id)
        .maybeSingle();
      if (profile) await stopSecondProject(stripe, admin, profile.id).catch((err) => console.error("Second project not stopped:", err));
      await logEvent({ name: "subscription_canceled", user_id: profile?.id ?? null, props: { subscription: subscription.id } });
    }
  }

  return NextResponse.json({ received: true });
}
