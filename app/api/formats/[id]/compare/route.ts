import { NextResponse } from "next/server";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { generateParsed } from "@/lib/claude/generate";
import { isOverBudget, openAiSession, OVER_BUDGET_MESSAGE, recordUsage } from "@/lib/claude/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { COMPARE_SYSTEM, CompareSchema, FramesInput, compareMessage, scoreComparison } from "@/lib/formats/ai";
import type { Breakdown, Fingerprint } from "@/lib/formats/types";

// Reading ~40 frames takes a little while.
export const maxDuration = 60;

// Paid members only (openAiSession checks access and the monthly AI budget).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const opened = await openAiSession();
  if ("response" in opened) return opened.response;
  const { session } = opened;
  if (isOverBudget(session)) return NextResponse.json({ error: OVER_BUDGET_MESSAGE }, { status: 429 });

  const { id } = await params;
  const input = FramesInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Vidéo illisible, réessaie avec un autre fichier." }, { status: 400 });

  // RLS: only published formats, only for members with access.
  const { data: format } = await session.supabase
    .from("viral_formats")
    .select("id, breakdown, fingerprint")
    .eq("id", id)
    .maybeSingle();
  if (!format) return NextResponse.json({ error: "Format introuvable." }, { status: 404 });
  const ref = { breakdown: format.breakdown as Breakdown, fingerprint: format.fingerprint as Fingerprint };

  try {
    // One retry: a rare malformed answer shouldn't cost the member an error.
    const ask = () =>
      generateParsed({
        // Room for the whole JSON: a cut-off answer can't be parsed.
        max_tokens: 12000,
        output_config: { effort: "low", format: betaZodOutputFormat(CompareSchema) },
        system: COMPARE_SYSTEM,
        messages: [compareMessage(ref, input.data)],
      });
    const response = await ask().catch((error) => {
      console.error("formats/compare: retrying after", error instanceof Error ? error.message : error);
      return ask();
    });
    if (!response) return NextResponse.json({ error: "L'analyse n'est pas disponible pour le moment." }, { status: 503 });
    await recordUsage(session, response.model, response.usage);
    const parsed = CompareSchema.safeParse(response.parsed_output);
    if (response.stop_reason === "refusal" || !parsed.success) {
      console.error("formats/compare: unusable response", response.stop_reason);
      return NextResponse.json({ error: "L'analyse a échoué, réessaie." }, { status: 502 });
    }

    const result = scoreComparison(ref, input.data.fingerprint, parsed.data);
    const admin = createAdminClient();
    const { data: saved } = admin
      ? await admin
          .from("format_attempts")
          .insert({ user_id: session.userId, format_id: format.id, score: result.score, result })
          .select("id, created_at")
          .single()
      : { data: null };
    return NextResponse.json({ result, attempt: saved });
  } catch (error) {
    console.error("formats/compare failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "L'analyse a échoué, réessaie." }, { status: 502 });
  }
}
