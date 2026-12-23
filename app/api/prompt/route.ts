import { NextResponse } from "next/server";
import { CHAT_MODEL, getClaude, textOf } from "@/lib/claude/client";
import { budgetUsedPercent, isOverBudget, openAiSession, recordUsage } from "@/lib/claude/guard";
import { buildProjectContext } from "@/lib/claude/project-context";

export const maxDuration = 60;

function fallbackContentIdeas(idea: string) {
  return [
    `Montre en 3 secondes le problème que "${idea}" résout, avant de montrer la solution.`,
    "Filme ton écran en train d'utiliser ton propre produit, en story, pas en publicité polie.",
    "Réponds à une critique ou une question fréquente de ton marché, en vidéo courte.",
  ];
}

const CONTENT_SYSTEM =
  "Tu es le coach marketing de SaaSFounder pour des créateurs de SaaS débutants. Tu proposes 3 idées de vidéos courtes concrètes, adaptées au produit, à la cible et au canal indiqué, et à ce que la personne accepte de faire (si elle refuse de se montrer, propose des formats sans visage : écran filmé, texte, carrousel). Chaque idée tient en une ou deux phrases et commence par l'accroche des 3 premières secondes entre guillemets. Une idée par ligne, sans numérotation ni introduction.";

export async function POST(request: Request) {
  const opened = await openAiSession("prompt");
  if ("response" in opened) return opened.response;
  const { session } = opened;

  const body = await request.json().catch(() => null);
  if (!body || typeof body.kind !== "string") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { data: builder } = await session.supabase
    .from("builder_progress")
    .select("idea_text")
    .eq("user_id", session.userId)
    .maybeSingle();
  const idea = String(builder?.idea_text || body.idea || "").trim().slice(0, 2000);

  if (body.kind === "content") {
    const channel = typeof body.tool === "string" ? body.tool.slice(0, 40) : "TikTok";
    const claude = getClaude();
    if (!claude || isOverBudget(session)) {
      return NextResponse.json({ ideas: fallbackContentIdeas(idea || "ton SaaS"), source: "fallback" });
    }
    try {
      const context = await buildProjectContext(session);
      const response = await claude.messages.create({
        model: CHAT_MODEL,
        max_tokens: 1500,
        output_config: { effort: "low" },
        system: CONTENT_SYSTEM,
        messages: [{ role: "user", content: `${context.text}\n\nCanal choisi : ${channel}. Donne-moi 3 idées de vidéos.` }],
      });
      const spent = await recordUsage(session, response.model, response.usage);
      const ideas = (textOf(response.content) ?? "")
        .split("\n")
        .map((line) => line.replace(/^[-*\d.\s]+/, "").trim())
        .filter(Boolean)
        .slice(0, 3);
      if (ideas.length) return NextResponse.json({ ideas, source: "claude", budgetUsed: budgetUsedPercent(spent, session.budgetUsd) });
    } catch (error) {
      console.error("prompt/content: failed:", error instanceof Error ? error.message : error);
    }
    return NextResponse.json({ ideas: fallbackContentIdeas(idea || "ton SaaS"), source: "fallback" });
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}
