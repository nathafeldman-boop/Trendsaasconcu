import { NextResponse } from "next/server";
import { isOverBudget, openAiSession, OVER_BUDGET_MESSAGE, recordUsage } from "@/lib/claude/guard";
import { buildProjectContext } from "@/lib/claude/project-context";
import { guideKey } from "@/lib/espace/guide";
import { findCompetitors } from "@/lib/library/competitors";
import { StoredCompetitorsSchema } from "@/lib/library/types";

// Several web searches in a row take up to a minute or two.
export const maxDuration = 180;

const DAY_MS = 24 * 60 * 60 * 1000;

export async function POST(request: Request) {
  // Part of every plan: it works on the member's idea.
  const opened = await openAiSession("idea");
  if ("response" in opened) return opened.response;
  const { session } = opened;
  const body = (await request.json().catch(() => ({}))) as { regenerate?: boolean };

  const { data: builder } = await session.supabase
    .from("builder_progress")
    .select("idea_text, competitors")
    .eq("user_id", session.userId)
    .maybeSingle();
  const idea = guideKey(String(builder?.idea_text ?? ""));
  if (!idea) return NextResponse.json({ error: "no_idea" }, { status: 400 });

  // Searches cost money: one analysis per idea, refreshed once a day at most.
  const stored = StoredCompetitorsSchema.safeParse(builder?.competitors);
  if (stored.success && stored.data.key === idea) {
    const fresh = Date.now() - Date.parse(stored.data.at) < DAY_MS;
    if (!body.regenerate || fresh) {
      return NextResponse.json({
        stored: stored.data,
        message: body.regenerate ? "Ton analyse a moins de 24 h : elle est encore à jour. Reviens demain pour la refaire." : undefined,
      });
    }
  }
  if (isOverBudget(session)) return NextResponse.json({ stored: null, message: OVER_BUDGET_MESSAGE });

  try {
    const context = await buildProjectContext(session);
    const result = await findCompetitors(context.text, idea, async (model, usage) => {
      session.spentUsd = await recordUsage(session, model, usage);
    });
    if (result) {
      const made = { key: idea, at: new Date().toISOString(), result };
      const { error } = await session.supabase.from("builder_progress").upsert({ user_id: session.userId, competitors: made });
      if (error) console.error("competitors: not saved:", error.message);
      return NextResponse.json({ stored: made });
    }
  } catch (error) {
    console.error("competitors: failed:", error instanceof Error ? error.message : error);
  }
  return NextResponse.json({ stored: null, message: "La recherche n'a rien donné de fiable cette fois. Précise ton idée (pour qui, quel problème) ou réessaie dans un moment." });
}
