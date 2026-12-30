"use client";

import Link from "next/link";
import { StepShell, type ShellProps } from "@/components/onboarding/step-shell";
import { PricingCards } from "@/components/pricing/pricing-cards";

export function PlansScreen({ shell }: { shell: ShellProps }) {
  return (
    <StepShell {...shell} layout="wide">
      <PricingCards />
      <p className="mt-6 text-center font-body text-[13px] text-ink-faint">
        <Link href="/acces" className="underline underline-offset-2 hover:text-ink">
          J&apos;ai un code d&apos;accès
        </Link>
      </p>
    </StepShell>
  );
}
