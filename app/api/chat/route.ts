import { NextResponse } from "next/server";
import type Anthropic from "@anthropic-ai/sdk";
import { CHAT_MODEL, getClaude, imageBlockFromDataUrl, textOf } from "@/lib/claude/client";
import { budgetUsedPercent, coachBlocked, openAiSession, NO_COACH_CREDIT_MESSAGE, OVER_BUDGET_MESSAGE, recordUsage, takeCoachCredit } from "@/lib/claude/guard";
import { COACH_SYSTEM } from "@/lib/claude/coach";
import { buildProjectContext } from "@/lib/claude/project-context";

export const maxDuration = 30;

const MAX_IMAGE_DATA_URL_LENGTH = 6_000_000;

type IncomingMessage = { role: string; content: string };

export async function POST(request: Request) {
  const opened = await openAiSession("coach");
  if ("response" in opened) return opened.response;
  const { session } = opened;

  const body = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.messages)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (coachBlocked(session)) {
    return NextResponse.json({ reply: OVER_BUDGET_MESSAGE, source: "budget", budgetUsed: 100 });
  }

  const claude = getClaude();
  if (!claude) {
    return NextResponse.json({
      reply:
        "Le coach IA n'est pas encore branché (il manque la clé Claude côté serveur). En attendant, suis les recommandations de ton espace.",
      source: "fallback",
    });
  }

  // The last 12 turns are plenty for a coaching thread and keep each call cheap.
  const history = (body.messages as unknown[])
    .filter((m): m is IncomingMessage => !!m && typeof m === "object" && "role" in m && "content" in m)
    .slice(-12)
    .map((m) => ({
      role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: String(m.content).slice(0, 2000),
    }));
  // The greeting shown in the UI is an assistant turn with nothing before it;
  // the API needs the conversation to start on the user.
  const firstUser = history.findIndex((m) => m.role === "user");
  const turns = firstUser === -1 ? [] : history.slice(firstUser);
  if (!turns.length) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const image =
    typeof body.image === "string" && body.image.startsWith("data:image/") && body.image.length <= MAX_IMAGE_DATA_URL_LENGTH
      ? imageBlockFromDataUrl(body.image)
      : null;

  const messages: Anthropic.MessageParam[] = turns.map((m, i) =>
    i === turns.length - 1 && image && m.role === "user"
      ? { role: "user", content: [image, { type: "text", text: m.content || "Que vois-tu sur cette capture ?" }] }
      : m
  );

  const credit = await takeCoachCredit(session);
  if (!credit.ok) {
    return credit.reason === "empty"
      ? NextResponse.json({ reply: NO_COACH_CREDIT_MESSAGE, source: "credits", creditsLeft: 0 })
      : NextResponse.json({ reply: "Le coach est momentanément indisponible, réessaie dans un instant.", source: "error" });
  }

  try {
    const context = await buildProjectContext(session, { stripe: true });
    const response = await claude.messages.create({
      model: CHAT_MODEL,
      max_tokens: 2000,
      output_config: { effort: "low" },
      // The system prompt and project brief stay identical across a
      // conversation, so later turns read them from the cache.
      cache_control: { type: "ephemeral" },
      system: [
        { type: "text", text: COACH_SYSTEM },
        { type: "text", text: `Contexte du projet de la personne :\n\n${context.text}` },
      ],
      messages,
    });
    const spent = await recordUsage(session, response.model, response.usage);
    const reply =
      response.stop_reason === "refusal"
        ? "Je ne peux pas t'aider sur ce point précis. Reformule ta question autour de ton SaaS et je m'y mets."
        : textOf(response.content);
    if (!reply) await credit.giveBack();
    return NextResponse.json({
      reply: reply ?? "Je n'ai pas réussi à répondre, réessaie dans un instant.",
      source: "claude",
      budgetUsed: budgetUsedPercent(spent, session.budgetUsd),
      ...(credit.left === null ? {} : { creditsLeft: reply ? credit.left : credit.left + 1 }),
    });
  } catch (error) {
    await credit.giveBack();
    console.error("chat: Claude call failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ reply: "Le coach est momentanément indisponible, réessaie dans un instant.", source: "error" });
  }
}
