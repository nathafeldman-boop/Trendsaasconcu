import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createStripeClient } from "@/lib/stripe/client";
import { ensureStripeCustomer } from "@/lib/stripe/customer";
import { paymentMethodConfiguration } from "@/lib/stripe/payment-methods";
import { logEvent } from "@/lib/analytics/server";
import { PROJECT_KIND, projectOffer } from "@/lib/projects/offers";
import { projectPrice, projectsState } from "@/lib/projects/server";

/** The payment page of the second project, for a member whose first SaaS is launched. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const offer = projectOffer(body?.offer);
  if (!offer || body?.termsAccepted !== true) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const { supabase, user } = await getAuth();
  const stripe = createStripeClient();
  const admin = createAdminClient();
  if (!supabase || !stripe || !admin) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const [{ data: profile }, state] = await Promise.all([
    supabase.from("profiles").select("has_access, is_admin, first_name, stripe_customer_id").eq("id", user.id).single(),
    projectsState(admin, user.id),
  ]);
  if (!profile?.has_access && !profile?.is_admin) return NextResponse.json({ error: "no_access" }, { status: 403 });
  if (state.paid) return NextResponse.json({ error: "already_paid" }, { status: 409 });
  // Before the launch, changing idea is free: nothing to sell yet.
  if (!state.launched) return NextResponse.json({ error: "not_launched" }, { status: 409 });

  const origin = new URL(request.url).origin;
  try {
    const now = new Date().toISOString();
    const metadata = { kind: PROJECT_KIND, user_id: user.id, offer: offer.id, terms_accepted_at: now };
    const [price, methods, customer] = await Promise.all([
      projectPrice(stripe, offer.id),
      paymentMethodConfiguration(stripe),
      ensureStripeCustomer(stripe, admin, user, profile),
    ]);
    await logEvent({ name: "second_project_checkout", user_id: user.id, props: { offer: offer.id } });
    const params: Stripe.Checkout.SessionCreateParams = {
      mode: offer.recurring ? "subscription" : "payment",
      adaptive_pricing: { enabled: false },
      locale: "fr",
      line_items: [{ price, quantity: 1 }],
      ...(methods ? { payment_method_configuration: methods } : { payment_method_types: ["card"] }),
      branding_settings: { display_name: "SaaSFounder", background_color: "#191919", button_color: "#ffffff", border_style: "rounded", font_family: "inter" },
      ...(offer.recurring
        ? { subscription_data: { description: `SaaSFounder · 2e projet · ${offer.label}`, metadata } }
        : {
            invoice_creation: { enabled: true, invoice_data: { description: "SaaSFounder · 2e projet · À vie", metadata } },
            payment_intent_data: { description: "SaaSFounder · 2e projet · À vie", statement_descriptor_suffix: "SAASFOUNDER", metadata },
          }),
      client_reference_id: user.id,
      ...(customer ? { customer } : { customer_email: user.email ?? undefined }),
      success_url: `${origin}/api/projets/confirm?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/espace/projets`,
      metadata,
    };
    const session = await stripe.checkout.sessions.create(params);
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("second project checkout:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Checkout failed" }, { status: 502 });
  }
}
