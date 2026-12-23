import { NextResponse } from "next/server";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { generateParsed } from "@/lib/claude/generate";
import { budgetUsedPercent, isOverBudget, openAiSession, OVER_BUDGET_MESSAGE, recordUsage } from "@/lib/claude/guard";
import { buildProjectContext } from "@/lib/claude/project-context";
import { fallbackPlan, guideKey, QUESTION_COUNTS, TRIAL_DAYS } from "@/lib/espace/guide";
import { GuidePlanSchema, StoredPlanSchema } from "@/lib/espace/guide-plan";

export const maxDuration = 60;

const SYSTEM = `Tu es l'architecte produit de SaaSFounder. À partir de l'idée d'un débutant, tu décides du plan de son SaaS. Ton plan remplit ensuite des prompts qu'il colle dans son outil de codage IA.

Chaque recommandation (« _why ») est une seule phrase, en tutoyant le créateur, qui parle de SON produit et de SES clients, sans jargon ni chiffre inventé.

- name : le nom du produit (garde le sien s'il en a un). pitch : une phrase simple.
- headline : 3 à 8 mots, le résultat obtenu par le client. subheadline : une phrase. cta : 2 à 4 mots.
- landing_sections : 5 à 7 sections, chacune « nom : ce qu'elle montre », propres à ce produit.
- style : clair, sombre ou vivant selon la cible. accent_color : une couleur hexadécimale lisible.
- login : « google » si la cible a presque toujours un compte Google, sinon « email ».
- questions_count : 3 (outil simple, client pressé), 5 (la plupart), 7 ou 10 seulement si le résultat dépend vraiment des réponses.
- questions : exactement 10, de la plus utile à la moins utile, pour que les 3 ou 5 premières suffisent. Elles s'adressent au client du produit, jamais au créateur. 3 à 4 réponses courtes chacune. use : ce que la réponse change dans le produit.
- onboarding_result : ce que le client voit à la fin, calculé avec ses réponses.
- paywall : « essai » quand la valeur se voit après quelques jours d'usage ou quand un professionnel doit tester avant de payer ; « direct » quand le résultat est immédiat, quand chaque utilisateur gratuit coûte cher (IA) ou quand l'onboarding donne déjà très envie.
- trial_days : le temps qu'il faut au client pour voir la valeur. 3 si elle se voit dès la première utilisation, 7 si elle se voit en une semaine d'usage, 14 si elle demande plusieurs semaines ou un usage hebdomadaire. paywall_why doit être cohérent avec cette durée : ne parle jamais d'un délai plus long que l'essai.
- price : prix mensuel en euros, celui de l'idée s'il existe.
- paywall_benefits : 3 à 4 avantages concrets, 8 mots maximum.
- first_win : la première victoire du client, en moins de 3 minutes.
- screens : 3 à 5 écrans. features : 3 à 5 fonctionnalités de la première version, de la plus importante à la moins importante, réalisables par un débutant. done_when : une vérification simple et visible.
- tables : 3 à 6 tables, chacune « nom_en_anglais : ce qu'elle contient ».

N'invente aucun avis client, aucun partenaire, aucune promesse de revenus ou de santé. Français, phrases courtes, sans tiret long.`;

export async function POST(request: Request) {
  const opened = await openAiSession("prompt");
  if ("response" in opened) return opened.response;
  const { session } = opened;
  const body = (await request.json().catch(() => ({}))) as { regenerate?: boolean };

  const { data: builder } = await session.supabase
    .from("builder_progress")
    .select("idea_text, guide_plan")
    .eq("user_id", session.userId)
    .maybeSingle();
  const idea = String(builder?.idea_text ?? "").trim();
  if (!idea) return NextResponse.json({ error: "No idea yet" }, { status: 400 });

  const key = guideKey(idea);
  const stored = StoredPlanSchema.safeParse(builder?.guide_plan);
  if (stored.success && stored.data.key === key && !body.regenerate) {
    return NextResponse.json({ plan: stored.data.plan, key, source: "cache" });
  }

  // A plan already made for this idea beats the generic one.
  const plan = stored.success && stored.data.key === key ? stored.data.plan : fallbackPlan(idea);
  const spare = (source: string, message: string) => NextResponse.json({ plan, key, source, message });
  if (isOverBudget(session)) return spare("budget", OVER_BUDGET_MESSAGE);

  try {
    const context = await buildProjectContext(session);
    const response = await generateParsed({
      max_tokens: 7000,
      output_config: { effort: "low", format: betaZodOutputFormat(GuidePlanSchema) },
      system: SYSTEM,
      messages: [{ role: "user", content: `${context.text}\n\nFais le plan de ce SaaS : ${key}` }],
    });
    if (response) {
      const spent = await recordUsage(session, response.model, response.usage);
      const parsed = GuidePlanSchema.safeParse(response.parsed_output);
      const usable = parsed.success && parsed.data.questions.length >= 10 && parsed.data.features.length > 0 && parsed.data.price > 0;
      if (usable && response.stop_reason !== "refusal") {
        // Keep the numbers on the values the guide offers.
        const nearest = (n: number, from: number[]) => from.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
        const made = {
          ...parsed.data,
          questions: parsed.data.questions.slice(0, 10),
          questions_count: nearest(parsed.data.questions_count, QUESTION_COUNTS),
          trial_days: nearest(parsed.data.trial_days, TRIAL_DAYS),
        };
        const { error } = await session.supabase
          .from("builder_progress")
          .upsert({ user_id: session.userId, guide_plan: { key, plan: made } });
        if (error) console.error("guide: plan not saved:", error.message);
        return NextResponse.json({ plan: made, key, source: "claude", budgetUsed: budgetUsedPercent(spent, session.budgetUsd) });
      }
      console.error("guide: unusable response", response.stop_reason);
    }
  } catch (error) {
    console.error("guide: failed:", error instanceof Error ? error.message : error);
  }
  return spare("fallback", "L'IA n'a pas pu répondre : voici un plan de base, déjà utilisable. Réessaie dans un moment pour le plan sur mesure.");
}
