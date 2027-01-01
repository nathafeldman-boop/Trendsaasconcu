import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Check } from "@/lib/site/types";

// What happens on the member's payment page over the last 30 days, read on
// their own Stripe with the key they connected. Read-only; anything the key
// can't see is listed in `missing` instead of failing.

export type StripeHealth = {
  opened: number | null;
  paid: number | null;
  refused: number | null;
  checks: Check[];
  missing: string[];
};

const DECLINES: Record<string, string> = {
  insufficient_funds: "pas assez d'argent sur le compte",
  card_declined: "carte refusée par la banque",
  generic_decline: "carte refusée par la banque",
  do_not_honor: "carte refusée par la banque",
  authentication_required: "validation dans l'appli de la banque pas faite",
  payment_intent_authentication_failure: "validation dans l'appli de la banque pas faite",
  expired_card: "carte expirée",
  incorrect_cvc: "code de la carte faux",
};

export async function stripeHealth(userId: string): Promise<StripeHealth | null> {
  const admin = createAdminClient();
  const { data } = (await admin?.from("stripe_connections").select("stripe_secret_key").eq("user_id", userId).maybeSingle()) ?? {};
  const key = data?.stripe_secret_key as string | undefined;
  if (!key) return null;
  const stripe = new Stripe(key, { timeout: 8000, maxNetworkRetries: 0 });
  const since = Math.floor(Date.now() / 1000) - 30 * 86_400;
  const missing: string[] = [];
  const read = async <T,>(name: string, request: Promise<{ data: T[] }>) => {
    try {
      return (await request).data;
    } catch (error) {
      if (error instanceof Stripe.errors.StripePermissionError) missing.push(name);
      else console.error("stripeHealth:", name, error instanceof Error ? error.message : error);
      return null;
    }
  };
  const [sessions, intents, webhooks, prices] = await Promise.all([
    read("Checkout Sessions", stripe.checkout.sessions.list({ limit: 100, created: { gte: since } })),
    read("PaymentIntents", stripe.paymentIntents.list({ limit: 100, created: { gte: since } })),
    read("Webhook Endpoints", stripe.webhookEndpoints.list({ limit: 50 })),
    read("Prices", stripe.prices.list({ active: true, limit: 10 })),
  ]);

  const checks: Check[] = [];
  if (key.includes("_test_"))
    checks.push({ id: "test", tone: "bad", title: "Ta clé est une clé de test", text: "Aucun vrai paiement ne passe avec elle. Passe Stripe en mode réel, puis reconnecte la clé qui commence par rk_live_." });
  if (prices && !prices.length)
    checks.push({ id: "prices", tone: "bad", title: "Aucun prix actif", text: "Ton SaaS n'a rien à vendre pour l'instant. Crée un produit avec un prix dans Stripe, ou laisse ton outil le faire.", prompt: "Crée dans Stripe le produit et le prix de mon abonnement, branche-les sur mon bouton d'achat et vérifie qu'un paiement test va jusqu'au bout." });

  const opened = sessions?.length ?? null;
  const paid = sessions?.filter((s) => s.status === "complete").length ?? null;
  const waiting = sessions?.filter((s) => s.status === "open").length ?? 0;
  if (opened !== null && paid !== null) {
    if (!opened)
      checks.push({ id: "nobody", tone: "warn", title: "Personne n'a ouvert ta page de paiement", text: "Ce n'est pas un souci de paiement : il faut des visiteurs, ou un bouton plus visible. Teste toi-même ton bouton d'achat.", prompt: "Teste le bouton d'achat de mon site de bout en bout : clic, page Stripe, retour sur le site. Corrige ce qui bloque et dis-moi ce que tu as trouvé." });
    else if (!paid && opened - waiting >= 3)
      checks.push({ id: "leak", tone: "bad", title: `${opened} personnes ont ouvert ta page de paiement, aucune n'a payé`, text: "Elles étaient prêtes à payer. Regarde si le prix affiché est le même que sur ton site, et si la page est en français avec les bons moyens de paiement." });
    else if (paid) checks.push({ id: "paid", tone: "ok", title: "Des paiements passent", text: `${paid} sur ${opened} ouvertures de la page de paiement.` });
  }
  const failed = intents?.filter((i) => i.last_payment_error && i.status !== "succeeded") ?? [];
  if (failed.length) {
    const reasons = new Map<string, number>();
    for (const i of failed) {
      const reason = DECLINES[i.last_payment_error?.decline_code ?? ""] ?? DECLINES[i.last_payment_error?.code ?? ""] ?? "autre raison";
      reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
    }
    checks.push({ id: "refused", tone: "warn", title: `${failed.length} paiement${failed.length > 1 ? "s" : ""} refusé${failed.length > 1 ? "s" : ""}`, text: `${[...reasons].map(([r, n]) => `${n} × ${r}`).join(", ")}. Écris à ces clients : ils voulaient payer.` });
  }
  if (webhooks) {
    const on = webhooks.filter((w) => w.status === "enabled");
    if (!on.length)
      checks.push({ id: "webhook", tone: "bad", title: "Stripe ne prévient pas ton site", text: "Il n'y a pas de webhook actif : un client peut payer sans que son accès s'ouvre.", prompt: "Crée le webhook Stripe de mon site pour checkout.session.completed, customer.subscription.updated et customer.subscription.deleted, vérifie la signature, ouvre et ferme l'accès du client selon l'événement, puis teste un paiement de bout en bout." });
    else if (!on.some((w) => w.enabled_events.some((e) => e === "*" || e === "checkout.session.completed")))
      checks.push({ id: "webhook", tone: "warn", title: "Le webhook n'écoute pas les paiements", text: "Il manque l'événement checkout.session.completed : vérifie que l'accès s'ouvre bien après un achat.", prompt: "Ajoute l'événement checkout.session.completed au webhook Stripe de mon site et vérifie que l'accès du client s'ouvre après un paiement test." });
    else checks.push({ id: "webhook", tone: "ok", title: "Ton site est prévenu des paiements", text: "Le webhook est actif." });
  }
  const order = { bad: 0, warn: 1, ok: 2 };
  checks.sort((a, b) => order[a.tone] - order[b.tone]);
  return { opened, paid, refused: intents ? failed.length : null, checks, missing };
}
