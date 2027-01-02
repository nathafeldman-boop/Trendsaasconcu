import { NextResponse } from "next/server";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { Answers } from "@/components/onboarding/funnel";
import { BOT_PATTERN } from "@/lib/analytics/server";
import { CHAT_MODEL, costOf, getClaude } from "@/lib/claude/client";
import { describeAnswers } from "@/lib/claude/project-context";
import { EngineSchema, IDEA_METHOD, ideaSignals, keptIdeas } from "@/lib/claude/idea-engine";
import { IDEA_INPUT_KEYS, type FoundIdea } from "@/lib/onboarding/found-idea";
import { libraryIdea } from "@/lib/onboarding/idea-library";
import { givenIdeas } from "@/lib/claude/given-ideas";
import { isRepeat } from "@/lib/claude/idea-variety";
import { createAdminClient } from "@/lib/supabase/admin";

// The idea revealed during the onboarding, before the visitor has an
// account: public, so it runs on the fast, cheap model, with a per-IP limit
// and a daily spend cap across all visitors (public_ai_usage). Whenever
// Claude can't or shouldn't be called, a hand-written idea for the same
// universe is served instead, so the reveal never fails.

export const maxDuration = 60;

const DAILY_BUDGET_USD = Number(process.env.PUBLIC_AI_DAILY_BUDGET_USD) || 1;

// Per server instance: enough for a regenerate or two, not for a script.
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 6;
const hits = new Map<string, { count: number; resetAt: number }>();

function limited(ip: string) {
  const now = Date.now();
  if (hits.size > 10_000) hits.clear();
  const entry = hits.get(ip);
  if (!entry || entry.resetAt < now) {
    hits.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_PER_WINDOW;
}

const SYSTEM = `Tu es l'expert idées de SaaSFounder. Un débutant vient de répondre à notre questionnaire. Trouve-lui UNE idée de SaaS qu'il peut construire avec une IA et vendre par abonnement. Écris 4 candidats très différents, puis une seule idée retenue. Respecte son temps disponible, sa cible préférée (pros ou particuliers) et son objectif.

${IDEA_METHOD}`;

function cleanAnswers(raw: unknown) {
  const answers: Answers = {};
  if (!raw || typeof raw !== "object") return answers;
  const source = raw as Record<string, unknown>;
  for (const key of IDEA_INPUT_KEYS) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) answers[key] = value.trim().slice(0, 200);
    else if (typeof value === "number" && Number.isFinite(value)) answers[key] = value;
  }
  return answers;
}

function tidy(idea: FoundIdea): FoundIdea {
  const text = (value: string, max: number) => value.trim().slice(0, max);
  return {
    title: text(idea.title, 60),
    pitch: text(idea.pitch, 200),
    target: text(idea.target, 200),
    problem: text(idea.problem, 400),
    price_per_month: Math.min(500, Math.max(3, Math.round(idea.price_per_month))),
    mvp: idea.mvp.map((feature) => text(feature, 140)).filter(Boolean).slice(0, 5),
    why_you: text(idea.why_you, 400),
    build_time: text(idea.build_time, 40),
    first_customers: text(idea.first_customers, 500),
  };
}

function parisDay() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { answers?: unknown; exclude?: unknown } | null;
  const answers = cleanAnswers(body?.answers);
  const exclude = typeof body?.exclude === "string" ? body.exclude.slice(0, 60) : undefined;
  const fallback = () => NextResponse.json({ idea: libraryIdea(answers.domain, answers.market ?? answers.audience, exclude), source: "library" });

  const ua = request.headers.get("user-agent") ?? "";
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (BOT_PATTERN.test(ua) || limited(ip)) return fallback();

  const claude = getClaude();
  const admin = createAdminClient();
  // Without the service role the spend can't be counted, so it isn't spent.
  if (!claude || !admin) return fallback();

  const { data: usage } = await admin.from("public_ai_usage").select("cost_usd").eq("day", parisDay()).maybeSingle();
  if (Number(usage?.cost_usd ?? 0) >= DAILY_BUDGET_USD) return fallback();

  const profile = describeAnswers(answers).join("\n");
  const chosen = answers.market ?? answers.audience;
  const market = chosen === "b2b" || chosen === "b2c" ? chosen : null;
  const hasUniverse = Boolean(answers.domain_libre) || (typeof answers.domain === "string" && !["any", "autre"].includes(answers.domain));
  const given = await givenIdeas(admin);
  const startedAt = Date.now();

  const universe = typeof answers.domain_libre === "string" && answers.domain_libre ? answers.domain_libre : hasUniverse ? String(answers.domain) : null;

  const ask = async () => {
    const response = await claude.beta.messages.parse({
      model: CHAT_MODEL,
      max_tokens: 6000,
      output_config: { effort: "low", format: betaZodOutputFormat(EngineSchema) },
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [
        {
          role: "user",
          content: [
            `Mes réponses :\n${profile || "- (aucune réponse)"}`,
            market ? `Ma cible : ${market === "b2b" ? "des professionnels" : "des particuliers"}.` : "Ma cible : peu importe, prends la plus facile à faire payer.",
            ideaSignals(given, market, universe),
            exclude ? `Propose une idée différente de « ${exclude} ».` : "",
            "Trouve-moi mon idée.",
          ]
            .filter(Boolean)
            .join("\n\n"),
        },
      ],
    });

    const { error } = await admin.rpc("add_public_ai_usage", { p_cost: costOf(response.model, response.usage) });
    if (error) console.error("onboarding idea: add_public_ai_usage failed:", error.message);

    const [strong] = keptIdeas(response.parsed_output);
    const idea = strong ?? keptIdeas(response.parsed_output, false)[0];
    if (!idea) console.error("onboarding idea: nothing kept", response.stop_reason);
    return idea ? { idea, strong: Boolean(strong) && !isRepeat(idea, given, profile) } : null;
  };

  try {
    let found = await ask();
    // One more try when the idea is weak or already given, unless the visitor already waited long.
    if (!found?.strong && Date.now() - startedAt < 12_000) {
      const second = await ask().catch(() => null);
      if (second && (second.strong || !found)) found = second;
    }
    return found ? NextResponse.json({ idea: tidy(found.idea), source: "claude" }) : fallback();
  } catch (error) {
    console.error("onboarding idea: generation failed:", error instanceof Error ? error.message : error);
    return fallback();
  }
}
