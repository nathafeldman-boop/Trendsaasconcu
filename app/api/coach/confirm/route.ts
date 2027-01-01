import { NextResponse } from "next/server";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createStripeClient } from "@/lib/stripe/client";
import { isPaidCheckout } from "@/lib/stripe/grant-access";
import { grantCoachPack, isCoachPackSession } from "@/lib/coach/server";

// Back from Stripe: the questions are added now rather than when the webhook lands.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("session_id");
  const back = (state: string) => NextResponse.redirect(new URL(`/espace/coach?pack=${state}`, url.origin), 303);
  const { user } = await getAuth();
  const stripe = createStripeClient();
  const admin = createAdminClient();
  if (!user) return NextResponse.redirect(new URL("/connexion?next=/espace/coach", url.origin), 303);
  if (!sessionId?.startsWith("cs_") || !stripe || !admin) return back("attente");
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.client_reference_id === user.id && isCoachPackSession(session) && isPaidCheckout(session)) {
      const { error } = await grantCoachPack(admin, session);
      if (!error) return back("ok");
      console.error("coach/confirm: grant failed:", error.message);
    }
  } catch (err) {
    console.error("coach/confirm:", err instanceof Error ? err.message : err);
  }
  return back("attente");
}
