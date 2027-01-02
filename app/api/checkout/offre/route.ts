import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { createStripeClient } from "@/lib/stripe/client";
import { isUpgrade, planFor } from "@/lib/stripe/plans";
import { paymentMethodConfiguration } from "@/lib/stripe/payment-methods";
import { resolvePrice } from "@/lib/stripe/prices";
import { ensureStripeCustomer } from "@/lib/stripe/customer";
import { couponPercent, EMAIL_OFFER_PLANS, readOfferToken } from "@/lib/stripe/email-offer";
import { logEvent } from "@/lib/analytics/server";

// A plan button in the -20 % (or -30 %) email: straight to Stripe, discount applied.
// GET /api/checkout/offre?t=<signed token>&plan=weekly|monthly|quarterly|lifetime
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const to = (path: string) => NextResponse.redirect(new URL(path, origin), 303);
  const token = url.searchParams.get("t");
  const planId = url.searchParams.get("plan");
  const offer = await readOfferToken(token);
  if (!offer) return to("/tarifs?offre=expiree");
  if (!EMAIL_OFFER_PLANS.includes(planId as (typeof EMAIL_OFFER_PLANS)[number])) return to("/tarifs");

  const stripe = createStripeClient();
  const admin = createAdminClient();
  if (!stripe || !admin) return to("/tarifs");

  try {
    const { data: profile } = await admin
      .from("profiles")
      .select("email, first_name, stripe_customer_id, has_access, plan")
      .eq("id", offer.userId)
      .maybeSingle();
    if (!profile) return to("/tarifs");
    // A member may use the link for a bigger plan, never to pay twice for the same one.
    if (profile.has_access && !isUpgrade(profile.plan, planId as (typeof EMAIL_OFFER_PLANS)[number])) return to(`/api/checkout/offre/fin?t=${encodeURIComponent(token!)}`);

    const id = planId as (typeof EMAIL_OFFER_PLANS)[number];
    // Always off the welcome price, even once its countdown is over: -20 % on
    // the standard price would cost more than what they saw on the site.
    const tier = "launch" as const;
    const plan = planFor(id, tier);
    const [priceId, methodsConfig] = await Promise.all([resolvePrice(stripe, plan, tier, origin), paymentMethodConfiguration(stripe)]);
    const user = { id: offer.userId, email: profile.email as string | null };
    const customer = await ensureStripeCustomer(stripe, admin, user, profile);
    const now = new Date().toISOString();
    const percent = couponPercent(offer.coupon);
    const metadata = { user_id: offer.userId, plan: plan.id, price_tier: tier, terms_accepted_at: now, offer: `email${percent}` };
    const oneTime = plan.billing.mode === "payment";
    const guarantee = `✅ -${percent} % appliqués. Satisfait ou remboursé : pas de résultat sous 48 h, tu es remboursé en totalité ([conditions](https://www.saasfounder.eu/remboursement)).`;
    const terms = oneTime
      ? "Paiement unique, accès à vie, immédiat."
      : `Accès immédiat. -${percent} % sur le 1er paiement, puis renouvellement ${plan.id === "weekly" ? "chaque semaine" : plan.id === "quarterly" ? "tous les 3 mois" : "chaque mois"} à ${plan.price}, résiliable en un clic.`;

    await logEvent({ name: "email_offer_click", user_id: offer.userId, props: { plan: plan.id, tier } });

    const session = await stripe.checkout.sessions.create({
      mode: oneTime ? "payment" : "subscription",
      adaptive_pricing: { enabled: false },
      locale: "fr",
      line_items: [{ price: priceId, quantity: 1 }],
      discounts: [{ coupon: offer.coupon }],
      ...(methodsConfig ? { payment_method_configuration: methodsConfig } : { payment_method_types: ["card"] }),
      custom_text: {
        submit: { message: `${guarantee} ${terms} Pas de carte bancaire ? Paie avec PayPal (bouton jaune en haut). En payant, tu acceptes les [CGV](https://www.saasfounder.eu/conditions).` },
        after_submit: { message: "Paiement sécurisé par Stripe. Dès qu'il est validé, tu arrives directement dans ton espace." },
      },
      ...(oneTime
        ? {
            invoice_creation: { enabled: true, invoice_data: { description: `SaaSFounder · ${plan.label}`, metadata } },
            payment_intent_data: { description: `SaaSFounder · ${plan.label}`, statement_descriptor_suffix: "SAASFOUNDER", metadata },
            ...(customer ? {} : { customer_creation: "always" as const }),
          }
        : { subscription_data: { description: `Abonnement SaaSFounder · ${plan.label}`, metadata } }),
      client_reference_id: offer.userId,
      customer,
      customer_email: customer ? undefined : (profile.email ?? undefined),
      success_url: `${origin}/api/checkout/offre/fin?t=${encodeURIComponent(token!)}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/tarifs?paiement=annule`,
      metadata,
      branding_settings: {
        display_name: "SaaSFounder",
        background_color: "#191919",
        button_color: "#ffffff",
        border_style: "rounded",
        font_family: "inter",
        icon: { type: "url", url: `${origin}/brand/stripe-icon.png` },
      },
    });
    return NextResponse.redirect(session.url!, 303);
  } catch (err) {
    console.error("Email offer checkout failed:", err instanceof Stripe.errors.StripeError ? err.message : err);
    return to("/tarifs");
  }
}
