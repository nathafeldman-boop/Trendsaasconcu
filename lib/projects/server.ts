import "server-only";
import type Stripe from "stripe";
import type { createAdminClient } from "@/lib/supabase/admin";
import { isPaidCheckout } from "@/lib/stripe/grant-access";
import { parseIdea } from "@/lib/launch/repo-files";
import { logEvent } from "@/lib/analytics/server";
import { PROJECT_KIND, projectOffer, type ProjectOfferId, type ProjectsState } from "@/lib/projects/offers";

type Admin = NonNullable<ReturnType<typeof createAdminClient>>;
type Builder = { idea_text?: string | null; guide_plan?: unknown; mvp_launched?: boolean | null } | null | undefined;

/** What to call a project: the name in its plan, or the first words of its idea. */
export function projectName(builder: Builder) {
  const planned = (builder?.guide_plan as { plan?: { name?: unknown } } | null)?.plan?.name;
  if (typeof planned === "string" && planned.trim()) return planned.trim().slice(0, 40);
  const idea = builder?.idea_text?.trim();
  return idea ? parseIdea(idea).title.slice(0, 40) : null;
}

export async function projectsState(admin: Admin, userId: string): Promise<ProjectsState> {
  const [{ data: second }, { data: builder }] = await Promise.all([
    admin.from("second_projects").select("active, current, other:parked->builder_progress").eq("user_id", userId).maybeSingle(),
    admin.from("builder_progress").select("idea_text, guide_plan, mvp_launched").eq("user_id", userId).maybeSingle(),
  ]);
  return {
    paid: Boolean(second?.active),
    current: second?.current === 2 ? 2 : 1,
    launched: Boolean(builder?.mvp_launched),
    names: { current: projectName(builder), other: projectName(second?.other as Builder) },
  };
}

export const isProjectSession = (session: Stripe.Checkout.Session) => session.metadata?.kind === PROJECT_KIND;

/** After a paid checkout (webhook and success page, whichever comes first): same values twice. */
export async function grantSecondProject(admin: Admin, session: Stripe.Checkout.Session) {
  const userId = session.client_reference_id ?? session.metadata?.user_id;
  const offer = projectOffer(session.metadata?.offer);
  if (!userId || !offer || !isPaidCheckout(session)) return { error: null };
  const subscription = typeof session.subscription === "string" ? session.subscription : (session.subscription?.id ?? null);
  return admin.from("second_projects").upsert({ user_id: userId, active: true, offer: offer.id, subscription_id: subscription });
}

/**
 * The second project's subscription changed. Unpaid or over: the member goes
 * back to their first project; the second one is kept, waiting.
 */
export async function syncSecondProject(admin: Admin, subscription: Stripe.Subscription) {
  const active = subscription.status === "active" || subscription.status === "trialing";
  const { data, error } = await admin
    .from("second_projects")
    .update({ active })
    .eq("subscription_id", subscription.id)
    .select("user_id, current")
    .maybeSingle();
  if (error || !data || active) return { error };
  if (data.current === 2) {
    const { error: switchError } = await admin.rpc("switch_project", { p_user: data.user_id, p_to: 1 });
    if (switchError) return { error: switchError };
  }
  await logEvent({ name: "second_project_ended", user_id: data.user_id, props: { status: subscription.status } });
  return { error: null };
}

/** The member's plan is over: the second project can't be used without it, so it stops renewing too. */
export async function stopSecondProject(stripe: Stripe, admin: Admin, userId: string) {
  const { data } = await admin.from("second_projects").select("subscription_id, active").eq("user_id", userId).maybeSingle();
  if (!data?.active || !data.subscription_id) return;
  await stripe.subscriptions.update(data.subscription_id, { cancel_at_period_end: true });
}

const lookupKey = (id: ProjectOfferId) => `saasfounder_project_${id}`;
const resolved = new Map<ProjectOfferId, string>();

/** The Stripe price of an offer, created the first time; refused if it isn't the amount shown. */
export async function projectPrice(stripe: Stripe, id: ProjectOfferId) {
  const cached = resolved.get(id);
  if (cached) return cached;
  const offer = projectOffer(id)!;
  const { data } = await stripe.prices.list({ lookup_keys: (["month", "quarter", "lifetime"] as const).map(lookupKey), active: true, limit: 3 });
  const found = data.find((p) => p.lookup_key === lookupKey(id));
  const same =
    found?.unit_amount === offer.cents &&
    found.currency === "eur" &&
    (offer.recurring
      ? found.recurring?.interval === offer.recurring.interval && found.recurring.interval_count === offer.recurring.interval_count
      : found.type === "one_time");
  if (found && same) {
    resolved.set(id, found.id);
    return found.id;
  }
  const other = data[0]?.product;
  const product = other
    ? typeof other === "string" ? other : other.id
    : (
        await stripe.products.create(
          {
            name: "SaaSFounder — 2e projet",
            description: "Lance un deuxième SaaS dans ton espace SaaSFounder, en plus du premier.",
            statement_descriptor: "SAASFOUNDER",
            metadata: { kind: PROJECT_KIND },
          },
          { idempotencyKey: "saasfounder-second-project-v1" }
        )
      ).id;
  const price = await stripe.prices.create(
    {
      product,
      currency: "eur",
      unit_amount: offer.cents,
      ...(offer.recurring ? { recurring: offer.recurring } : {}),
      lookup_key: lookupKey(id),
      transfer_lookup_key: true,
      nickname: `2e projet · ${offer.label}`,
      metadata: { kind: PROJECT_KIND },
    },
    { idempotencyKey: `saasfounder-second-project-${id}-${offer.cents}` }
  );
  resolved.set(id, price.id);
  return price.id;
}
