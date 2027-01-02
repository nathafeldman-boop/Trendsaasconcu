import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasFeature } from "@/lib/stripe/plans";
import { getAuth } from "@/lib/supabase/auth";
import { CreationTab } from "@/components/espace/creation-tab";
import { StoredPlanSchema } from "@/lib/espace/guide-plan";
import type { StoredChoices } from "@/lib/espace/guide";
import { IdeasSchema } from "@/lib/espace/ideas";

export const metadata: Metadata = {
  title: "Création de SaaS — SaaSFounder",
};

const HAS_SAAS_EXISTING = "J'ai déjà un SaaS en ligne";

export default async function EspacePage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const { supabase, user } = await getAuth();
  if (!supabase || !user) return null;

  const { checkout } = await searchParams;

  const admin = createAdminClient();
  const [profileRes, onboardingRes, builderRes, launchRes, stripeRes, siteRes] = await Promise.all([
    supabase.from("profiles").select("first_name, plan, is_admin").eq("id", user.id).single(),
    supabase.from("onboarding_responses").select("answers").eq("user_id", user.id).maybeSingle(),
    supabase
      .from("builder_progress")
      .select("has_idea, idea_text, chosen_tool, checklist, mvp_launched, launched_at, ai_ideas, build_prompt, build_prompt_key, guide_plan, guide_choices")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase.from("launch_state").select("repo_full_name, supabase_ref").eq("user_id", user.id).maybeSingle(),
    // No client SELECT policy on this table: only whether it exists.
    admin ? admin.from("stripe_connections").select("user_id").eq("user_id", user.id).maybeSingle() : null,
    supabase.from("member_sites").select("report").eq("user_id", user.id).maybeSingle(),
  ]);

  // `site` comes from the current questionnaire; `hasSaas` from the previous
  // one, still stored for older accounts.
  const answers = (onboardingRes.data?.answers ?? {}) as { site?: string; hasSaas?: string };
  const hasExistingSaas = answers.site === "oui" || answers.hasSaas === HAS_SAAS_EXISTING;

  const b = builderRes.data;
  const ideas = IdeasSchema.safeParse(b?.ai_ideas);
  const guide = StoredPlanSchema.safeParse(b?.guide_plan);

  return (
    <CreationTab
      userId={user.id}
      plan={profileRes.data?.is_admin ? null : (profileRes.data?.plan ?? null)}
      canIdeas={Boolean(profileRes.data?.is_admin) || hasFeature(profileRes.data?.plan, "ideas")}
      siteOnline={Boolean((siteRes.data?.report as { reachable?: boolean } | null)?.reachable)}
      stripe={!stripeRes?.data && (profileRes.data?.is_admin || hasFeature(profileRes.data?.plan, "revenue")) ? "ask" : null}
      firstName={profileRes.data?.first_name ?? null}
      checkoutSuccess={checkout === "success"}
      hasExistingSaas={hasExistingSaas}
      autopilotStarted={Boolean(launchRes.data?.repo_full_name || launchRes.data?.supabase_ref)}
      initialBuilder={{
        has_idea: b?.has_idea ?? null,
        idea_text: b?.idea_text ?? "",
        chosen_tool: b?.chosen_tool ?? null,
        checklist: (b?.checklist as Record<string, boolean>) ?? {},
        mvp_launched: b?.mvp_launched ?? false,
        launched_at: b?.launched_at ?? null,
      }}
      initialIdeas={ideas.success ? ideas.data.ideas : null}
      initialPrompt={b?.build_prompt && b.build_prompt_key ? { text: b.build_prompt, key: b.build_prompt_key } : null}
      initialPlan={guide.success ? guide.data : null}
      initialChoices={(b?.guide_choices as StoredChoices | null) ?? null}
    />
  );
}
