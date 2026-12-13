import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createStripeClient } from "@/lib/stripe/client";
import { grantAccessFromCheckout, isPaidCheckout } from "@/lib/stripe/grant-access";
import { readOfferToken } from "@/lib/stripe/email-offer";

// Back from Stripe after the -20 % email offer: unlock the account now (the
// webhook does it too), sign the buyer in on this browser, and open the app.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const to = (path: string) => NextResponse.redirect(new URL(path, url.origin), 303);
  const offer = await readOfferToken(url.searchParams.get("t"));
  const admin = createAdminClient();
  if (!offer || !admin) return to("/connexion?next=/espace");

  const sessionId = url.searchParams.get("session_id");
  const stripe = createStripeClient();
  if (stripe && sessionId?.startsWith("cs_")) {
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const buyer = session.client_reference_id ?? session.metadata?.user_id;
      if (buyer === offer.userId && isPaidCheckout(session)) {
        const { error } = await grantAccessFromCheckout(admin, session);
        if (error) console.error("offre/fin: grant failed:", error.message);
      }
    } catch (err) {
      console.error("offre/fin: session lookup failed:", err instanceof Error ? err.message : err);
    }
  }

  const supabase = await createClient();
  const { data: claims } = (await supabase?.auth.getClaims()) ?? { data: null };
  if (supabase && claims?.claims?.sub !== offer.userId) {
    const { data: profile } = await admin.from("profiles").select("email").eq("id", offer.userId).maybeSingle();
    if (profile?.email) {
      const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: profile.email });
      const hash = data?.properties?.hashed_token;
      if (hash && !error) {
        const { error: verifyError } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: hash });
        if (verifyError) console.error("offre/fin: sign-in failed:", verifyError.message);
      } else if (error) console.error("offre/fin: link failed:", error.message);
    }
  }
  return to("/espace?checkout=success");
}
