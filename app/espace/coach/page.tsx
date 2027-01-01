import type { Metadata } from "next";
import { getAuth } from "@/lib/supabase/auth";
import { lacksFeature } from "@/lib/espace/access";
import { AskTeam } from "@/components/espace/ask-team";
import { PlanLock } from "@/components/espace/plan-lock";
import { createAdminClient } from "@/lib/supabase/admin";
import { coachCredits } from "@/lib/stripe/plans";
import { budgetUsedPercent, coachQuestionsBought, coachQuestionsUsed, monthlyBudgetUsd, monthlySpendUsd } from "@/lib/claude/guard";
import { CHECKLIST_ITEMS, CODE_TOOLS } from "@/lib/espace/content";
import { CoachChatLoader } from "@/components/espace/coach-chat-loader";

export const metadata: Metadata = {
  title: "Coach IA — SaaSFounder",
};

export default async function CoachPage({ searchParams }: { searchParams: Promise<{ q?: string; pack?: string }> }) {
  const { supabase, user } = await getAuth();
  if (!supabase || !user) return null;
  const { q, pack } = await searchParams;
  const question = typeof q === "string" ? q.slice(0, 600) : "";
  if (await lacksFeature(supabase, user.id, "coach")) {
    return (
      <>
        <AskTeam key={question} question={question} />
        <PlanLock feature="coach" heading="h2" />
      </>
    );
  }

  // stripe_connections has no client SELECT policy: only check it exists, server-side.
  const admin = createAdminClient();

  const [profileRes, builderRes, marketingRes, spent, asked, bought, stripeRes] = await Promise.all([
    supabase.from("profiles").select("first_name, plan, is_admin").eq("id", user.id).single(),
    supabase.from("builder_progress").select("idea_text, chosen_tool, checklist, mvp_launched").eq("user_id", user.id).maybeSingle(),
    supabase.from("marketing_progress").select("chosen_channel").eq("user_id", user.id).maybeSingle(),
    monthlySpendUsd(supabase, user.id),
    coachQuestionsUsed(supabase, user.id),
    coachQuestionsBought(supabase, user.id),
    admin ? admin.from("stripe_connections").select("user_id").eq("user_id", user.id).maybeSingle() : null,
  ]);

  const b = builderRes.data;
  const checklist = (b?.checklist ?? {}) as Record<string, boolean>;
  const idea = b?.idea_text?.split("\n")[0]?.trim();
  const limit = coachCredits(profileRes.data?.plan, Boolean(profileRes.data?.is_admin));
  const facts = [
    { label: "Idée", value: idea ? (idea.length > 48 ? `${idea.slice(0, 46)}…` : idea) : "pas encore choisie" },
    { label: "Outil", value: CODE_TOOLS.find((t) => t.id === b?.chosen_tool)?.name ?? "pas encore choisi" },
    {
      label: "Lancement",
      value: b?.mvp_launched
        ? "MVP en ligne"
        : `${CHECKLIST_ITEMS.filter((item) => checklist[item.id]).length}/${CHECKLIST_ITEMS.length} étapes`,
    },
    { label: "Stripe", value: stripeRes?.data ? "connecté" : "pas connecté" },
    { label: "Canal", value: marketingRes.data?.chosen_channel ?? "pas encore choisi" },
  ];

  return (
    <CoachChatLoader
      userId={user.id}
      firstName={profileRes.data?.first_name ?? null}
      initialQuestion={question}
      initialBudgetUsed={budgetUsedPercent(spent, monthlyBudgetUsd(profileRes.data?.plan))}
      credits={limit === null ? null : { limit, left: Math.max(0, limit - asked) + bought }}
      pack={pack === "ok" || pack === "attente" ? pack : null}
      facts={facts}
    />
  );
}
