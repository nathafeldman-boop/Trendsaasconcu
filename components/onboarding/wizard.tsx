"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { track } from "@/lib/analytics/track";
import { belongsInSpace, useMember } from "@/lib/member";
import { STEPS, getSequence, type Answers, type Step } from "@/components/onboarding/funnel";
import { MessageScreen, MultiScreen, ScaleScreen, SingleScreen, SliderScreen, TextScreen, UrlScreen } from "@/components/onboarding/question-screens";
import {
  AccountScreen,
  AnalysisScreen,
  BeforeAfterScreen,
  CapScreen,
  DiagnosisScreen,
  GuaranteeScreen,
  LoadingScreen,
  ProjectionScreen,
  RoadmapScreen,
  Saas101Screen,
  TrustScreen,
} from "@/components/onboarding/story-screens";
import { CommitScreen } from "@/components/onboarding/commit-screen";
import { PlansScreen } from "@/components/onboarding/plans-screen";
import { FOUND_IDEA_KEY, ideaToText, readFoundIdea } from "@/lib/onboarding/found-idea";
import { requestIdea } from "@/lib/onboarding/idea-request";

// v2: the funnel was rebuilt (different questions and order), so answers and
// positions saved by the previous version are deliberately not reused.
const STORAGE_KEY = "saasfounder-onboarding-v2";

/** Where to resume someone who left on a screen of another version of the questionnaire. */
const PAST_STEPS: Record<string, string> = {
  proof: "trust",
  payments: "living",
  price: "living",
  autoClients: "living",
  doneForYou: "living",
  potential: "living",
  build: "living",
  value: "commit",
  idea: "method",
  coachChat: "guarantee",
  planBuild: "guarantee",
};

function readStoredState(): { stepId: string; answers: Answers } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as { stepId?: string; answers?: Answers };
      const stepId = saved.stepId ?? STEPS[0].id;
      return { stepId: PAST_STEPS[stepId] ?? stepId, answers: saved.answers ?? {} };
    }
  } catch {
    // ignore corrupted local storage
  }
  return { stepId: STEPS[0].id, answers: {} };
}

/** Steps actually shown: conditions met, and no signup step once signed in. */
function visibleSteps(answers: Answers, signedIn: boolean | null) {
  return getSequence(answers).filter((s) => !(s.type === "account" && signedIn));
}

/**
 * Where `stepId` sits in the visible sequence. A step that's no longer
 * visible (the signup step after Google brings someone back, or a branch
 * whose condition changed) resolves to the next visible step after it.
 */
function resolveIndex(stepId: string, sequence: Step[]) {
  const index = sequence.findIndex((s) => s.id === stepId);
  if (index !== -1) return index;
  const order = STEPS.findIndex((s) => s.id === stepId);
  const after = sequence.findIndex((s) => STEPS.indexOf(s) > order);
  return after === -1 ? sequence.length - 1 : after;
}

export function OnboardingWizard() {
  const [stepId, setStepId] = useState(() => readStoredState().stepId);
  const [answers, setAnswers] = useState<Answers>(() => readStoredState().answers);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  // Paid already (even a second ago): their space, never the plans again.
  const member = useMember();
  const leaving = member.status === "member" && !member.admin;
  useEffect(() => {
    if (leaving) window.location.replace("/espace");
  }, [leaving]);

  // Who's here: decides whether the signup step shows.
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setSignedIn(!!data.user);
    });
  }, []);

  const sequence = visibleSteps(answers, signedIn);
  const index = resolveIndex(stepId, sequence);
  const step = sequence[index];

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ stepId: step.id, answers }));
    } catch {
      // storage unavailable, continue without persistence
    }

    const supabase = createClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      supabase
        .from("onboarding_responses")
        .upsert({ user_id: data.user.id, answers }, { onConflict: "user_id" })
        .then(() => {});
      supabase
        .from("profiles")
        .update({ current_path: `/commencer · étape ${index + 1}/${sequence.length} · ${step.id}` })
        .eq("id", data.user.id)
        .then(() => {});
    });
  }, [step.id, answers, index, sequence.length]);

  // Their idea is found in the background once we know who they want to sell
  // to: it waits in their space, without a screen of its own here.
  const foundIdea = typeof answers.found_idea === "string" ? answers.found_idea : null;
  const ideaAsked = useRef(false);
  useEffect(() => {
    if (!signedIn || leaving || foundIdea || !answers.audience || step.id === "audience" || ideaAsked.current) return;
    ideaAsked.current = true;
    void requestIdea(answers).then((result) => {
      if (!result) return;
      setAnswers((current) => (current.found_idea ? current : { ...current, [FOUND_IDEA_KEY]: JSON.stringify(result.idea) }));
      track("idea_found", { source: result.source });
    });
  }, [signedIn, leaving, foundIdea, answers, step.id]);

  // That idea the member's idea in their account. Never overwrites
  // one they already have.
  const ideaSaved = useRef(false);
  useEffect(() => {
    if (!signedIn || !foundIdea || ideaSaved.current) return;
    const idea = readFoundIdea({ found_idea: foundIdea });
    const supabase = createClient();
    if (!idea || !supabase) return;
    ideaSaved.current = true;
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      const { data: row } = await supabase.from("builder_progress").select("idea_text").eq("user_id", data.user.id).maybeSingle();
      if (row?.idea_text) return;
      await supabase
        .from("builder_progress")
        .upsert({ user_id: data.user.id, idea_text: ideaToText(idea), has_idea: false }, { onConflict: "user_id" });
    })();
  }, [signedIn, foundIdea]);

  // One onboarding_step per step reached, for the drop-off chart in /admin.
  const trackedStep = useRef<string | null>(null);
  useEffect(() => {
    if (trackedStep.current === step.id) return;
    trackedStep.current = step.id;
    track("onboarding_step", { step: step.id, index, total: sequence.length });
  }, [step.id, index, sequence.length]);

  /** Merge into the answers and return the merged result, for an immediate goNext. */
  const answer = useCallback(
    (patch: Answers) => {
      setAnswers((current) => ({ ...current, ...patch }));
      return { ...answers, ...patch };
    },
    [answers]
  );

  // Moves on from the step on screen, using the answers just given: a new
  // answer can open (or close) a branch, e.g. "jamais" adds "Un SaaS, c'est quoi ?".
  const goNext = useCallback(
    (fresh?: Answers) => {
      const nextSequence = visibleSteps(fresh ?? answers, signedIn);
      const from = resolveIndex(step.id, nextSequence);
      const atCurrent = nextSequence[from]?.id === step.id;
      const target = atCurrent ? Math.min(from + 1, nextSequence.length - 1) : from;
      setStepId(nextSequence[target].id);
      window.scrollTo({ top: 0 });
    },
    [answers, signedIn, step.id]
  );

  const goBack = () => {
    setStepId(sequence[Math.max(0, index - 1)].id);
    window.scrollTo({ top: 0 });
  };

  const shell = { step: index, total: sequence.length, onBack: index > 0 ? goBack : undefined };
  const next = () => goNext();

  function renderStep() {
    switch (step.type) {
      case "single":
        return <SingleScreen shell={shell} step={step} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "multi":
        return <MultiScreen shell={shell} step={step} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "scale":
        return <ScaleScreen shell={shell} step={step} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "slider":
        return <SliderScreen shell={shell} step={step} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "text":
        return <TextScreen shell={shell} step={step} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "url":
        return <UrlScreen shell={shell} step={step} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "message":
        return <MessageScreen shell={shell} step={step} onNext={next} />;
      case "saas101":
        return <Saas101Screen shell={shell} onNext={next} />;
      case "trust":
        return <TrustScreen shell={shell} onNext={next} />;
      case "analysis":
        return <AnalysisScreen shell={shell} answers={answers} onNext={next} />;
      case "loading":
        return <LoadingScreen shell={shell} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "projection":
        return <ProjectionScreen shell={shell} answers={answers} onNext={next} />;
      case "diagnosis":
        return <DiagnosisScreen shell={shell} onNext={next} />;
      case "account":
        return (
          <AccountScreen
            shell={shell}
            onDone={async () => {
              // An older account may be a member's: their space, not the next question.
              const { data } = (await createClient()?.auth.getSession()) ?? { data: { session: null } };
              const created = data.session?.user.created_at;
              const older = created ? Date.now() - new Date(created).getTime() > 2 * 60 * 1000 : false;
              if (older && (await belongsInSpace())) {
                window.location.replace("/espace");
                return;
              }
              // Signed in now: the sequence drops this step, and resolveIndex
              // lands on the one right after it.
              setSignedIn(true);
              window.scrollTo({ top: 0 });
            }}
          />
        );
      case "beforeAfter":
        return <BeforeAfterScreen shell={shell} onNext={next} />;
      case "cap":
        return <CapScreen shell={shell} onNext={next} />;
      case "roadmap":
        return <RoadmapScreen shell={shell} onNext={next} />;
      case "commit":
        return <CommitScreen shell={shell} onNext={next} />;
      case "guarantee":
        return <GuaranteeScreen shell={shell} onNext={next} />;
      case "plans":
        return <PlansScreen shell={shell} />;
    }
  }

  if (leaving) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <Loader2 className="size-6 animate-spin text-accent" />
        <p className="font-display text-[22px] font-semibold text-ink">Tu es déjà membre. On ouvre ton espace…</p>
        <a href="/espace" className="font-body text-[14px] text-ink-muted underline underline-offset-2">
          Ouvrir mon espace
        </a>
      </div>
    );
  }

  return (
    // A CSS entrance, never fully transparent: coming back from Google's window,
    // a phone can hold script animations and leave the new screen black.
    <div key={step.id} className="motion-safe:animate-step-in">
      {renderStep()}
    </div>
  );
}
