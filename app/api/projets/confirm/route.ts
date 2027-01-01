import { NextResponse } from "next/server";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createStripeClient } from "@/lib/stripe/client";
import { grantSecondProject, isProjectSession } from "@/lib/projects/server";

// Back from Stripe: unlocked now rather than when the webhook lands.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("session_id");
  const back = NextResponse.redirect(new URL("/espace/projets?paye=1", url.origin), 303);
  const { user } = await getAuth();
  const stripe = createStripeClient();
  const admin = createAdminClient();
  if (!user) return NextResponse.redirect(new URL("/connexion?next=/espace/projets", url.origin), 303);
  if (!sessionId?.startsWith("cs_") || !stripe || !admin) return back;
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["subscription"] });
    const status = (session.subscription as { status?: string } | null)?.status;
    // An old success link must not reopen a subscription that has ended.
    const running = session.mode === "payment" || status === "active" || status === "trialing";
    const fresh = session.created > Date.now() / 1000 - 86_400;
    if (session.client_reference_id === user.id && isProjectSession(session) && running && fresh) {
      const { error } = await grantSecondProject(admin, session);
      if (error) console.error("projets/confirm: grant failed:", error.message);
    }
  } catch (err) {
    console.error("projets/confirm:", err instanceof Error ? err.message : err);
  }
  return back;
}
