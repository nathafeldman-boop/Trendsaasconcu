import type Stripe from "stripe";
import type { createAdminClient } from "@/lib/supabase/admin";

type AdminClient = NonNullable<ReturnType<typeof createAdminClient>>;

/**
 * The member's Stripe customer, created the first time they reach the
 * payment step (email, first name, SaaSFounder tag), paid or not, so the
 * ones who leave can be found in Stripe. Null when it can't be created.
 */
export async function ensureStripeCustomer(
  stripe: Stripe,
  admin: AdminClient | null,
  user: { id: string; email?: string | null },
  profile: { stripe_customer_id?: string | null; first_name?: string | null } | null
): Promise<string | undefined> {
  if (profile?.stripe_customer_id) return profile.stripe_customer_id;
  if (!user.email) return undefined;
  const created = await stripe.customers
    .create({ email: user.email, name: profile?.first_name || undefined, metadata: { app: "saasfounder", user_id: user.id } })
    .catch((err) => {
      console.error("Stripe customer not created:", err instanceof Error ? err.message : err);
      return null;
    });
  if (!created) return undefined;
  await admin?.from("profiles").update({ stripe_customer_id: created.id }).eq("id", user.id);
  return created.id;
}
