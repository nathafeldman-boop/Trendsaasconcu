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
import { IdeaScreen } from "@/components/onboarding/idea-reveal";
import { BuildScreen } from "@/components/onboarding/build-screen";
import { ValueScreen } from "@/components/onboarding/value-screen";
import { CommitScreen } from "@/components/onboarding/commit-screen";
import { PhoneScreen, PotentialScreen, ProjectionScreen, DiagnosisScreen } from "@/components/onboarding/potential-screen";
import { ideaToText, readFoundIdea } from "@/lib/onboarding/found-idea";

// v2: the funnel was rebuilt (different questions and order), so answers and
// positions saved by the previous version are deliberately not reused.
const STORAGE_KEY = "saasfounder-onboarding-v2";

// The idea text this browser last saved as the member's idea.
const SAVED_IDEA_KEY = "sf_saved_idea";

function readSavedIdea() {
  try {
    return window.localStorage.getItem(SAVED_IDEA_KEY);
  } catch {
    return null;
  }
}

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

  // The idea found here becomes the member's idea once the account exists.
  // Another idea or price picked on the idea step replaces it, but an idea
  // that didn't come from this questionnaire is never overwritten.
  const savedIdea = useRef<string | null>(null);
  const saving = useRef<Promise<void>>(Promise.resolve());
  const foundIdea = typeof answers.found_idea === "string" ? answers.found_idea : null;
  useEffect(() => {
    if (!signedIn || !foundIdea) return;
    const idea = readFoundIdea({ found_idea: foundIdea });
    const supabase = createClient();
    if (!idea || !supabase) return;
    const text = ideaToText(idea);
    // One save at a time, so the last choice is the one that stays.
    saving.current = saving.current
      .then(async () => {
        const { data } = await supabase.auth.getUser();
        if (!data.user) return;
        const { data: row, error: readError } = await supabase
          .from("builder_progress")
          .select("idea_text")
          .eq("user_id", data.user.id)
          .maybeSingle();
        if (readError) return;
        const current = row?.idea_text;
        if (current && (current === text || current !== (savedIdea.current ?? readSavedIdea()))) return;
        const { error } = await supabase
          .from("builder_progress")
          .upsert({ user_id: data.user.id, idea_text: text, has_idea: false }, { onConflict: "user_id" });
        if (error) return;
        savedIdea.current = text;
        try {
          window.localStorage.setItem(SAVED_IDEA_KEY, text);
        } catch {
          // storage unavailable: remembered for this page only
        }
      })
      .catch(() => {});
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
        return <IdeaScreen shell={shell} answers={answers} onAnswer={answer} onNext={goNext} />;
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
    <AnimatePresence mode="wait">
      <motion.div key={step.id} {...stepTransition}>
        {renderStep()}
      </motion.div>
    </AnimatePresence>
  );
}
