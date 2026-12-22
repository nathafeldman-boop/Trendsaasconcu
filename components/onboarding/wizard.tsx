"use client";

import { BeforeAfterScreen, RoadmapScreen, TrustScreen } from "@/components/onboarding/trust-screens";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { track } from "@/lib/analytics/track";
import { STEPS, getSequence, type Answers, type Step } from "@/components/onboarding/funnel";
import {
  AccountScreen,
  AnalysisScreen,
  LoadingScreen,
  MessageScreen,
  MultiScreen,
  PlansScreen,
  Saas101Screen,
  ScaleScreen,
  SingleScreen,
  SliderScreen,
  TextScreen,
  UrlScreen,
} from "@/components/onboarding/funnel-screens";
import { IdeaReadyScreen } from "@/components/onboarding/idea-reveal";
import { BuildScreen } from "@/components/onboarding/build-screen";
import { CoachChatScreen, PlanBuildScreen } from "@/components/onboarding/coach-screens";
import { COACH_MOMENTS, CoachToast, coachSays } from "@/components/onboarding/coach";
import { useFirstName } from "@/components/onboarding/trust-screens";
import { useVariant } from "@/lib/ab";
import { ValueScreen } from "@/components/onboarding/value-screen";
import { CommitScreen } from "@/components/onboarding/commit-screen";
import { PhoneScreen, PotentialScreen, ProjectionScreen, DiagnosisScreen } from "@/components/onboarding/potential-screen";
import { ideaToText, readFoundIdea } from "@/lib/onboarding/found-idea";

// v2: the funnel was rebuilt (different questions and order), so answers and
// positions saved by the previous version are deliberately not reused.
const STORAGE_KEY = "saasfounder-onboarding-v2";

function readStoredState(): { stepId: string; answers: Answers } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as { stepId?: string; answers?: Answers };
      return { stepId: saved.stepId ?? STEPS[0].id, answers: saved.answers ?? {} };
    }
  } catch {
    // ignore corrupted local storage
  }
  return { stepId: STEPS[0].id, answers: {} };
}

/** Steps actually shown: conditions met, and no signup step once signed in. */
const COACH_ONLY = new Set(["coachChat", "planBuild"]);

function visibleSteps(answers: Answers, signedIn: boolean | null, coach: boolean) {
  return getSequence(answers).filter((s) => !(s.type === "account" && signedIn) && (coach || !COACH_ONLY.has(s.type)));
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

const stepTransition = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] as const } },
  exit: { opacity: 0, y: -10, transition: { duration: 0.12, ease: "easeIn" as const } },
};

export function OnboardingWizard() {
  const [stepId, setStepId] = useState(() => readStoredState().stepId);
  const [answers, setAnswers] = useState<Answers>(() => readStoredState().answers);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  // Who's here: decides whether the signup step shows.
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      setSignedIn(!!data.user);
    });
  }, []);

  // A/B test on the end of the onboarding (lib/ab.ts onboarding_end).
  const coach = useVariant("onboarding_end") === 1;
  const sequence = visibleSteps(answers, signedIn, coach);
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

  // The idea revealed before signup becomes the member's idea once the
  // account exists (signup here, or back from Google). Never overwrites an
  // idea a returning member already has.
  const ideaSaved = useRef(false);
  const foundIdea = typeof answers.found_idea === "string" ? answers.found_idea : null;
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

  const firstName = useFirstName();

  // One onboarding_step per step reached, for the drop-off chart in /admin.
  const trackedStep = useRef<string | null>(null);
  useEffect(() => {
    if (trackedStep.current === step.id) return;
    trackedStep.current = step.id;
    track("onboarding_step", { step: step.id, index, total: sequence.length });
    // Max cheers at the big moments.
    const moment = coach ? COACH_MOMENTS[step.id] : undefined;
    if (moment) {
      const id = window.setTimeout(() => coachSays(moment.replace("{name}", firstName ? `, ${firstName}` : "")), 900);
      return () => window.clearTimeout(id);
    }
  }, [step.id, index, sequence.length, firstName, coach]);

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
      const nextSequence = visibleSteps(fresh ?? answers, signedIn, coach);
      const from = resolveIndex(step.id, nextSequence);
      const atCurrent = nextSequence[from]?.id === step.id;
      const target = atCurrent ? Math.min(from + 1, nextSequence.length - 1) : from;
      setStepId(nextSequence[target].id);
      window.scrollTo({ top: 0 });
    },
    [answers, signedIn, step.id, coach]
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
        return <SingleScreen key={step.id} shell={shell} step={step} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "multi":
        return <MultiScreen key={step.id} shell={shell} step={step} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "scale":
        return <ScaleScreen shell={shell} step={step} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "slider":
        return <SliderScreen shell={shell} step={step} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "text":
        return <TextScreen key={step.id} shell={shell} step={step} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "url":
        return <UrlScreen key={step.id} shell={shell} step={step} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "coachChat":
        return <CoachChatScreen shell={shell} onNext={next} />;
      case "planBuild":
        return <PlanBuildScreen shell={shell} answers={answers} onNext={next} />;
      case "message":
        return <MessageScreen shell={shell} step={step} onNext={next} />;
      case "saas101":
        return <Saas101Screen shell={shell} onNext={next} />;
      case "trust":
        return <TrustScreen shell={shell} onNext={next} />;
      case "roadmap":
        return <RoadmapScreen shell={shell} onNext={next} />;
      case "beforeAfter":
        return <BeforeAfterScreen shell={shell} onNext={next} />;
      case "analysis":
        return <AnalysisScreen shell={shell} answers={answers} onNext={next} />;
      case "loading":
        return <LoadingScreen shell={shell} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "idea":
        return <IdeaReadyScreen shell={shell} answers={answers} onAnswer={answer} onNext={goNext} />;
      case "account":
        return (
          <AccountScreen
            shell={shell}
            answers={answers}
            onDone={() => {
              // Signed in now: the sequence drops this step, and resolveIndex
              // lands on the one right after it.
              setSignedIn(true);
              window.scrollTo({ top: 0 });
            }}
          />
        );
      case "projection":
        return <ProjectionScreen shell={shell} answers={answers} onNext={next} />;
      case "diagnosis":
        return <DiagnosisScreen shell={shell} answers={answers} onNext={next} />;
      case "potential":
        return <PotentialScreen shell={shell} answers={answers} onNext={next} />;
      case "phone":
        return <PhoneScreen shell={shell} answers={answers} onNext={next} />;
      case "build":
        return <BuildScreen shell={shell} answers={answers} onNext={next} />;
      case "value":
        return <ValueScreen shell={shell} answers={answers} onNext={next} />;
      case "commit":
        return <CommitScreen shell={shell} answers={answers} onNext={next} />;
      case "plans":
        return <PlansScreen shell={shell} answers={answers} />;
    }
  }

  return (
    <>
      <CoachToast />
      <AnimatePresence mode="wait">
        <motion.div key={step.id} {...stepTransition}>
          {renderStep()}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
