"use client";

import dynamic from "next/dynamic";

const OnboardingWizard = dynamic(
  () => import("@/components/onboarding/wizard").then((m) => m.OnboardingWizard),
  { ssr: false }
);

// Black and white, like the landing page: the accent color becomes white
// for the whole questionnaire (globals.css .theme-mono).
export function WizardLoader() {
  return (
    <div className="theme-mono">
      <OnboardingWizard />
    </div>
  );
}
