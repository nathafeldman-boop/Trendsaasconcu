"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Logo } from "@/components/ui/logo";
import { ProgressBar } from "@/components/onboarding/progress-bar";
import { cn } from "@/lib/utils";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function StepShell({
  step,
  total,
  onBack,
  eyebrow,
  title,
  subtitle,
  children,
  footer,
  center = false,
}: {
  step: number;
  total: number;
  onBack?: () => void;
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /** Centered layout for statement screens (messages, barrier, objective). */
  center?: boolean;
}) {
  return (
    // The last step holds the payment window, which must keep its real size.
    <div className={cn("flex min-h-screen flex-col", step < total - 1 && "large:min-h-[83vh] large:[zoom:1.2]")}>
      <header className="flex w-full items-center justify-between px-5 py-6 sm:px-8 lg:py-5 lg:mx-auto lg:max-w-[1200px] lg:px-12">
        <Logo />
      </header>

      {/* Computer: the question on the left (it stays in view), the answers on
          the right, across the whole screen. Centered screens stay centered,
          only larger. Phone and tablet: one column. */}
      <div className="mx-auto w-full max-w-xl flex-1 px-5 pb-16 sm:px-8 lg:pb-5 lg:max-w-[1200px] lg:px-12">
        <ProgressBar step={step} total={total} />

        <div className={cn(!center && "lg:mt-[clamp(8px,5vh,64px)] lg:grid lg:grid-cols-[1fr_1.1fr] lg:items-start lg:gap-20", center && "lg:mx-auto lg:max-w-[760px]")}>
        <div className={cn(!center && "lg:sticky lg:top-12")}>
        <div className="mt-6 h-5">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 font-body text-[13px] text-ink-faint transition-colors hover:text-ink-muted"
            >
              <ArrowLeft className="size-3.5" />
              Question précédente
            </button>
          ) : null}
        </div>

        <div className={cn("mt-8 lg:mt-5", center && "flex flex-col items-center text-center")}>
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
            <Eyebrow tone="accent" className={cn(center && "justify-center")}>
              {eyebrow}
            </Eyebrow>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.6, delay: 0.05, ease: EASE }}
            className="text-chrome mt-4 font-display text-[30px] font-normal leading-[1.1] lg:text-balance tracking-[-0.04em] sm:text-[38px] lg:text-[clamp(44px,3.9vw,60px)] lg:leading-[1.05]"
          >
            {/* No "?" alone on its line, no line break inside "veux-tu". */}
            {typeof title === "string" ? title.replace(/ ([?!:;])/g, "\u00a0$1").replace(/-/g, "-\u2060") : title}
          </motion.h1>
          {subtitle ? (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15, ease: EASE }}
              className={cn("mt-3 max-w-md font-body text-[15px] leading-relaxed text-ink-muted lg:mt-5 lg:text-[19px]", center && "mx-auto lg:max-w-xl")}
            >
              {subtitle}
            </motion.p>
          ) : null}
        </div>
        </div>

        <div className={cn("contents", !center && "lg:block lg:pt-3")}>
        {children ? (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, ease: EASE }}
            className="mt-8"
          >
            {children}
          </motion.div>
        ) : null}

        {/* Always on screen: nobody has to scroll down to find "Continuer". */}
        {footer ? (
          <div className="sticky bottom-0 z-20 mt-8 lg:mt-5 bg-gradient-to-t from-canvas from-70% to-transparent pb-[max(env(safe-area-inset-bottom),16px)] pt-6">
            {footer}
          </div>
        ) : null}
        </div>
        </div>

        <p className="mt-10 font-body text-[12px] lg:mt-6 text-ink-faint">
          Tes réponses sont enregistrées au fur et à mesure.{" "}
          <Link href="/" className="underline underline-offset-2 hover:text-ink-muted">
            Retour à l&apos;accueil
          </Link>
        </p>
      </div>
    </div>
  );
}
