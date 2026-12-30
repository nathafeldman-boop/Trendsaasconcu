"use client";

import dynamic from "next/dynamic";
import { ONBOARDING_THEME } from "@/components/onboarding/theme";

const OnboardingWizard = dynamic(
  () => import("@/components/onboarding/wizard").then((m) => m.OnboardingWizard),
  { ssr: false }
);

export function WizardLoader() {
  return (
    <div className={`${ONBOARDING_THEME} min-h-screen`}>
      <OnboardingWizard />
    </div>
  );
}
