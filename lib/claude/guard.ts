import { NextResponse } from "next/server";
import type { createClient } from "@/lib/supabase/server";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { costOf } from "@/lib/claude/client";
import { coachCredits, hasFeature, isPlanId, planFor, type Feature } from "@/lib/stripe/plans";

// Hard ceiling on what one customer can cost in Claude calls per calendar
// month (UTC): about 1.30 € on the monthly plan and 1.80 € on the 3-month and
// lifetime ones, never more than 2 €. Typical usage is a few cents.
const BASE_BUDGET_USD = Number(process.env.AI_MONTHLY_BUDGET_USD) || 1.5;

/** The monthly ceiling for a plan: more for the longer plans (aiCredit in lib/stripe/plans.ts). */
export function monthlyBudgetUsd(plan: string | null | undefined) {
  return BASE_BUDGET_USD * (isPlanId(plan) ? planFor(plan).aiCredit : 1);
}

type ServerSupabase = NonNullable<Awaited<ReturnType<typeof createClient>>>;

export type AiSession = {
  supabase: ServerSupabase;
  userId: string;
  firstName: string | null;
  spentUsd: number;
  budgetUsd: number;
  /** Coach questions a month, or null when the plan doesn't count them. */
  coachLimit: number | null;
};

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

/**
 * Every Claude-backed route starts here: signed in, paying (or admin), on a
 * plan that includes the feature, and under this month's budget. Returns
 * either the session or the response to send back as-is.
 */
export async function openAiSession(feature?: Feature): Promise<{ session: AiSession } | { response: NextResponse }> {
  const { supabase, user } = await getAuth();
  if (!supabase) return { response: NextResponse.json({ error: "Not configured" }, { status: 503 }) };
  if (!user) return { response: NextResponse.json({ error: "Not authenticated" }, { status: 401 }) };

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name, has_access, is_admin, plan")
    .eq("id", user.id)
    .single();
  // The AI is part of the paid plan: free accounts never spend API credit.
  if (!profile?.has_access && !profile?.is_admin) {
    return { response: NextResponse.json({ error: "no_access" }, { status: 403 }) };
  }
  // Some features come with the longer plans only (lib/stripe/plans.ts).
  if (feature && !profile?.is_admin && !hasFeature(profile?.plan, feature)) {
    return { response: NextResponse.json({ error: "plan", feature }, { status: 403 }) };
  }

  return {
    session: {
      supabase,
      userId: user.id,
      firstName: profile?.first_name ?? null,
      spentUsd: await monthlySpendUsd(supabase, user.id),
      budgetUsd: monthlyBudgetUsd(profile?.plan),
      coachLimit: coachCredits(profile?.plan, Boolean(profile?.is_admin)),
    },
  };
}

/** What this user's Claude calls have cost so far this month, in USD. */
export async function monthlySpendUsd(supabase: ServerSupabase, userId: string) {
  const { data: usage } = await supabase
    .from("ai_usage")
    .select("cost_usd")
    .eq("user_id", userId)
    .eq("month", currentMonth())
    .maybeSingle();
  return Number(usage?.cost_usd ?? 0);
}

/** Coach questions asked this month. */
export async function coachQuestionsUsed(supabase: ServerSupabase, userId: string) {
  const { data } = await supabase.from("ai_usage").select("coach_questions").eq("user_id", userId).eq("month", currentMonth()).maybeSingle();
  return Number(data?.coach_questions ?? 0);
}

/** Questions bought in packs and not used yet. */
export async function coachQuestionsBought(supabase: ServerSupabase, userId: string) {
  const { data } = await supabase.from("coach_balances").select("questions").eq("user_id", userId).maybeSingle();
  return Number(data?.questions ?? 0);
}

/**
 * Counted questions are bounded by their number, and some are paid for: the
 * month's AI budget, shared with the other tools, must not block them.
 */
export function coachBlocked(session: AiSession) {
  return session.coachLimit === null && isOverBudget(session);
}

export const NO_COACH_CREDIT_MESSAGE =
  "Tu as utilisé toutes tes questions au coach ce mois-ci : elles reviennent le 1er du mois prochain. Tu peux en ajouter dans ton espace, page Coach IA, ou écrire à l'équipe SaaSFounder.";

export type CoachCredit = { ok: true; left: number | null; giveBack: () => Promise<void> } | { ok: false; reason: "empty" | "error" };

/** Takes one coach question before Claude is called; give it back when no answer came. */
export async function takeCoachCredit(session: AiSession): Promise<CoachCredit> {
  if (session.coachLimit === null) return { ok: true, left: null, giveBack: async () => {} };
  const admin = createAdminClient();
  if (!admin) return { ok: false, reason: "error" };
  const { data, error } = await admin.rpc("take_coach_question", { p_user_id: session.userId, p_limit: session.coachLimit });
  if (error) {
    console.error("takeCoachCredit failed:", error.message);
    return { ok: false, reason: "error" };
  }
  const taken = data as { source: string; left: number } | null;
  if (!taken) return { ok: false, reason: "empty" };
  return {
    ok: true,
    left: taken.left,
    giveBack: async () => {
      const { error: failed } = await admin.rpc("give_back_coach_question", { p_user_id: session.userId, p_source: taken.source });
      if (failed) console.error("giveBack coach credit failed:", failed.message);
    },
  };
}

export function isOverBudget(session: AiSession) {
  return session.spentUsd >= session.budgetUsd;
}

/** Share of this month's budget used, 0–100, for the UI. */
export function budgetUsedPercent(spentUsd: number, budgetUsd: number) {
  return Math.min(100, Math.round((spentUsd / budgetUsd) * 100));
}

export const OVER_BUDGET_MESSAGE =
  "Tu as utilisé tout ton crédit IA de ce mois-ci : il se recharge le 1er du mois prochain. En attendant, les guides, prompts et recommandations de ton espace restent disponibles.";

/**
 * Adds the real cost of a response to the user's monthly total. Written with
 * the service-role client: clients can read ai_usage but never write it.
 * Returns the user's new monthly total.
 */
export async function recordUsage(
  session: AiSession,
  model: string,
  usage: Parameters<typeof costOf>[1]
) {
  const cost = costOf(model, usage);
  const admin = createAdminClient();
  if (!admin) {
    console.error("recordUsage: SUPABASE_SERVICE_ROLE_KEY missing, AI usage not recorded");
    return session.spentUsd + cost;
  }
  const { error } = await admin.rpc("add_ai_usage", { p_user_id: session.userId, p_cost: cost });
  if (error) console.error("recordUsage: add_ai_usage failed:", error.message);
  return session.spentUsd + cost;
}
