import { NextResponse } from "next/server";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { generateParsed } from "@/lib/claude/generate";
import { isOverBudget, openAiSession, OVER_BUDGET_MESSAGE, recordUsage, budgetUsedPercent } from "@/lib/claude/guard";
import { buildProjectContext } from "@/lib/claude/project-context";
import { IdeasSchema } from "@/lib/espace/ideas";
import { givenIdeas } from "@/lib/claude/given-ideas";
import { EngineSchema, IDEA_METHOD, ideaSignals, keptIdeas } from "@/lib/claude/idea-engine";
import { createAdminClient } from "@/lib/supabase/admin";

// Three detailed ideas can take a while.
export const maxDuration = 60;

const SYSTEM = `Tu es l'expert idées de SaaSFounder. Trouve à un débutant 3 idées de SaaS qu'il peut construire avec une IA et vendre par abonnement. Écris 7 candidats très différents, puis les 3 meilleurs en entier : 3 publics et 3 problèmes différents. Respecte strictement son profil : temps disponible, ce qu'il refuse de faire (pas d'appels, pas de vidéo face caméra…), cible préférée, échéance, budget. S'il a déjà une idée dans son projet, ne la recopie pas.

${IDEA_METHOD}`;

export async function POST(request: Request) {
  const opened = await openAiSession("ideas");
  if ("response" in opened) return opened.response;
  const { session } = opened;

  const body = (await request.json().catch(() => ({}))) as { regenerate?: boolean };

  const { data: builder } = await session.supabase
    .from("builder_progress")
    .select("ai_ideas")
    .eq("user_id", session.userId)
    .maybeSingle();
  const cached = IdeasSchema.safeParse(builder?.ai_ideas);
  if (cached.success && cached.data.ideas.length && !body.regenerate) {
    return NextResponse.json({ ideas: cached.data.ideas, source: "cache", budgetUsed: budgetUsedPercent(session.spentUsd, session.budgetUsd) });
  }

  if (isOverBudget(session)) {
    return NextResponse.json({ ideas: null, source: "budget", message: OVER_BUDGET_MESSAGE, budgetUsed: 100 });
  }

  const [context, given, { data: onboarding }] = await Promise.all([
    buildProjectContext(session),
    givenIdeas(createAdminClient()),
    session.supabase.from("onboarding_responses").select("answers").eq("user_id", session.userId).maybeSingle(),
  ]);
  const answers = (onboarding?.answers ?? {}) as Record<string, unknown>;
  const chosen = answers.market ?? answers.audience;
  const text = (value: unknown) => (typeof value === "string" ? value : "");
  const universe = text(answers.domain_libre) || (["", "any", "autre"].includes(text(answers.domain)) ? "" : text(answers.domain)) || null;
  const signals = ideaSignals(given, chosen === "b2b" || chosen === "b2c" ? chosen : null, universe);

  try {
    const response = await generateParsed({
      max_tokens: 10000,
      output_config: { effort: "medium", format: betaZodOutputFormat(EngineSchema) },
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: `Voici mon profil et mon projet :\n\n${context.text}\n\n${signals}\n\nTrouve-moi mes 3 idées.`,
        },
      ],
    });
    if (!response) return NextResponse.json({ ideas: null, source: "fallback" });

    const spent = await recordUsage(session, response.model, response.usage);
    const strong = keptIdeas(response.parsed_output);
    const ideas = (strong.length ? strong : keptIdeas(response.parsed_output, false)).slice(0, 3);
    if (response.stop_reason === "refusal" || !ideas.length) {
      console.error("ideas: unusable response", response.stop_reason);
      return NextResponse.json({ ideas: null, source: "fallback", budgetUsed: budgetUsedPercent(spent, session.budgetUsd) });
    }

    await session.supabase.from("builder_progress").upsert({ user_id: session.userId, ai_ideas: { ideas } });
    return NextResponse.json({ ideas, source: "claude", budgetUsed: budgetUsedPercent(spent, session.budgetUsd) });
  } catch (error) {
    console.error("ideas: generation failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ideas: null, source: "fallback" });
  }
}
