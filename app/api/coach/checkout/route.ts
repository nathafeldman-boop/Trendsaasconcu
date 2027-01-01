import { NextResponse } from "next/server";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createStripeClient } from "@/lib/stripe/client";
import { ensureStripeCustomer } from "@/lib/stripe/customer";
import { paymentMethodConfiguration } from "@/lib/stripe/payment-methods";
import { coachCredits } from "@/lib/stripe/plans";
import { logEvent } from "@/lib/analytics/server";
import { COACH_PACK_KIND, coachPack } from "@/lib/coach/packs";

/** The payment page of a pack of coach questions, for a plan that counts them. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const pack = coachPack(body?.pack);
  if (!pack || body?.termsAccepted !== true) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const { supabase, user } = await getAuth();
  const stripe = createStripeClient();
  const admin = createAdminClient();
  if (!supabase || !stripe || !admin) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("has_access, is_admin, plan, first_name, stripe_customer_id").eq("id", user.id).single();
  if (!profile?.has_access) return NextResponse.json({ error: "no_access" }, { status: 403 });
  // Nothing to sell to a plan whose questions aren't counted, nor to one without the coach.
  if (coachCredits(profile.plan, Boolean(profile.is_admin)) === null) return NextResponse.json({ error: "not_needed" }, { status: 409 });

  const origin = new URL(request.url).origin;
  const description = `SaaSFounder · ${pack.questions} questions au coach IA`;
  const metadata = { kind: COACH_PACK_KIND, user_id: user.id, pack: pack.id, terms_accepted_at: new Date().toISOString() };
  try {
    const [methods, customer] = await Promise.all([paymentMethodConfiguration(stripe), ensureStripeCustomer(stripe, admin, user, profile)]);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      adaptive_pricing: { enabled: false },
      locale: "fr",
      line_items: [
        {
          quantity: 1,
          price_data: { currency: "eur", unit_amount: pack.cents, product_data: { name: `${pack.questions} questions au coach IA`, metadata: { kind: COACH_PACK_KIND } } },
        },
      ],
      ...(methods ? { payment_method_configuration: methods } : { payment_method_types: ["card"] }),
      branding_settings: { display_name: "SaaSFounder", background_color: "#191919", button_color: "#ffffff", border_style: "rounded", font_family: "inter" },
      invoice_creation: { enabled: true, invoice_data: { description, metadata } },
      payment_intent_data: { description, statement_descriptor_suffix: "SAASFOUNDER", metadata },
      client_reference_id: user.id,
      ...(customer ? { customer } : { customer_email: user.email ?? undefined }),
      success_url: `${origin}/api/coach/confirm?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/espace/coach`,
      metadata,
    });
    await logEvent({ name: "coach_pack_checkout", user_id: user.id, props: { pack: pack.id, questions: pack.questions } });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("coach pack checkout:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Checkout failed" }, { status: 502 });
  }
}
