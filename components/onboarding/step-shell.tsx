"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const TYPE_MS = 18;

export type ShellProps = { step: number; total: number; onBack?: () => void };

/** The title typing itself. The whole text is laid out from the start, so nothing moves. */
function Typed({ text }: { text: string }) {
  const still = useReducedMotion();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (still || shown >= text.length) return;
    const id = window.setTimeout(() => setShown((n) => n + 1), TYPE_MS);
    return () => window.clearTimeout(id);
  }, [shown, still, text.length]);
  const cut = still ? text.length : shown;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.slice(0, cut)}
        <span className="opacity-0">{text.slice(cut)}</span>
      </span>
    </>
  );
}

export function StepTitle({ children, soft, className }: { children: React.ReactNode; soft?: React.ReactNode; className?: string }) {
  return (
    <h1
      className={cn(
        "text-balance font-display text-[27px] font-semibold leading-[1.04] tracking-[-0.03em] text-ink sm:text-[34px] lg:text-[clamp(36px,3.3vw,50px)]",
        className
      )}
    >
      {/* No "?" alone on its line. */}
      {typeof children === "string" ? <Typed text={children.replace(/ ([?!:;])/g, "\u00a0$1")} /> : children}
      {soft ? <span className="block text-accent">{soft}</span> : null}
    </h1>
  );
}

export function StepShell({
  step,
  total,
  onBack,
  icon,
  eyebrow,
  title,
  soft,
  subtitle,
  children,
  footer,
  layout = "split",
}: ShellProps & {
  /** Drawing or badge above the eyebrow. */
  icon?: React.ReactNode;
  eyebrow?: string;
  title?: React.ReactNode;
  /** Second line of the title, in blue-grey. */
  soft?: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /**
   * On a computer: "split" puts the question on the left and the answers on
   * the right, "left" and "center" keep one column, "wide" leaves the width
   * to the content. On a phone, always one column.
   */
  layout?: "split" | "left" | "center" | "wide";
}) {
  const center = layout === "center";
  const split = layout === "split";
  const percent = Math.min(100, Math.round((step / Math.max(1, total - 1)) * 100));
  return (
    // The last step holds the payment window, which must keep its real size.
    <div className={cn("flex min-h-screen flex-col", step < total - 1 && "large:min-h-[83vh] large:[zoom:1.2]")}>
      <header className="flex w-full items-center justify-center border-b border-white/[0.07] px-5 py-4 sm:px-8 lg:mx-auto lg:max-w-[1200px] lg:justify-start lg:border-0 lg:px-12 lg:py-5">
        <Link href="/" aria-label="Accueil SaaSFounder">
          <Logo />
        </Link>
      </header>

      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-[17px] pb-10 pt-8 sm:px-8 lg:max-w-[1200px] lg:px-12 lg:pb-5 lg:pt-0">
        <div className="h-1 shrink-0 overflow-hidden rounded-[3px] bg-white/[0.08]">
          <div
            role="progressbar"
            aria-label="Avancement du questionnaire"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-full rounded-[3px] bg-gradient-to-r from-[#78828f] to-accent shadow-[0_0_14px_rgba(174,185,204,0.26)] transition-[width] duration-500 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>

        <div className="mt-5 h-5 shrink-0">
          {onBack ? (
            <button type="button" onClick={onBack} className="font-body text-[14px] text-ink-faint transition-colors hover:text-ink">
              ← Question précédente
            </button>
          ) : null}
        </div>

        <div
          className={cn(
            "mt-10 lg:mt-[clamp(16px,7vh,80px)]",
            split && "lg:grid lg:grid-cols-[1fr_1.1fr] lg:items-start lg:gap-20",
            center && "flex flex-col items-center text-center lg:mx-auto lg:w-full lg:max-w-[760px]",
            layout === "left" && "lg:mx-auto lg:w-full lg:max-w-[760px]"
          )}
        >
          {eyebrow || title || icon ? (
            <div className={cn(split && "lg:sticky lg:top-12", center && "flex flex-col items-center")}>
              {icon}
              {eyebrow ? <p className="mb-4 font-mono text-[11.5px] font-medium uppercase tracking-[0.18em] text-accent">{eyebrow}</p> : null}
              {title ? <StepTitle soft={soft}>{title}</StepTitle> : null}
              {subtitle ? (
                <div className="mt-4 max-w-[60ch] text-pretty font-body text-[17px] leading-[1.6] text-ink-muted lg:text-[19px]">{subtitle}</div>
              ) : null}
            </div>
          ) : null}

          <div className={cn("w-full", split && "lg:pt-1")}>
            {children ? (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1, ease: EASE }}
                className={cn((title || eyebrow) && "mt-[30px]", split && "lg:mt-0")}
              >
                {children}
              </motion.div>
            ) : null}

            {/* Always on screen: nobody has to scroll down to find "Continuer". */}
            {footer ? (
              <div
                className={cn(
                  "sticky bottom-0 z-20 mt-4 bg-gradient-to-t from-canvas from-70% to-transparent pb-[max(env(safe-area-inset-bottom),16px)] pt-6",
                  center && "flex justify-center"
                )}
              >
                {footer}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
