import "server-only";
import type Stripe from "stripe";
import type { createAdminClient } from "@/lib/supabase/admin";
import { logEvent } from "@/lib/analytics/server";
import { COACH_PACK_KIND, coachPack } from "@/lib/coach/packs";
import { isPaidCheckout } from "@/lib/stripe/grant-access";

type Admin = NonNullable<ReturnType<typeof createAdminClient>>;

export const isCoachPackSession = (session: Stripe.Checkout.Session) => session.metadata?.kind === COACH_PACK_KIND;

/** After a paid checkout (webhook and success page, whichever comes first): the session counts once. */
export async function grantCoachPack(admin: Admin, session: Stripe.Checkout.Session) {
  const userId = session.client_reference_id ?? session.metadata?.user_id;
  const pack = coachPack(session.metadata?.pack);
  if (!userId || !pack || !isPaidCheckout(session)) return { error: null };
  const { data, error } = await admin.rpc("grant_coach_pack", {
    p_session: session.id,
    p_user_id: userId,
    p_questions: pack.questions,
    p_amount: session.amount_total ?? pack.cents,
  });
  if (data === true) {
    await logEvent({ name: "coach_pack_paid", user_id: userId, props: { pack: pack.id, questions: pack.questions, amount: (session.amount_total ?? 0) / 100 } });
  }
  return { error };
}
