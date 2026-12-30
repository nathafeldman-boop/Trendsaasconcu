"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Fingerprint } from "lucide-react";
import { StepShell, type ShellProps } from "@/components/onboarding/step-shell";

// Right before the plans: they make themselves a promise, then hold their
// finger on the print until the ring fills. Letting go early resets it.

const HOLD_MS = 1800;
const RING = 2 * Math.PI * 62;

export function CommitScreen({ shell, onNext }: { shell: ShellProps; onNext: () => void }) {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const start = useRef<number | null>(null);
  const frame = useRef<number | null>(null);

  useEffect(() => () => {
    if (frame.current) cancelAnimationFrame(frame.current);
  }, []);

  function tick(now: number) {
    if (start.current === null) return;
    const p = Math.min(1, (now - start.current) / HOLD_MS);
    setProgress(p);
    if (p >= 1) {
      start.current = null;
      setDone(true);
      navigator.vibrate?.([30, 40, 60]);
      window.setTimeout(onNext, 900);
      return;
    }
    frame.current = requestAnimationFrame(tick);
  }

  function press(e: React.PointerEvent) {
    if (done) return;
    e.preventDefault();
    begin();
  }

  function begin() {
    if (start.current !== null) return;
    navigator.vibrate?.(15);
    start.current = performance.now();
    frame.current = requestAnimationFrame(tick);
  }

  function release() {
    if (done || start.current === null) return;
    start.current = null;
    if (frame.current) cancelAnimationFrame(frame.current);
    setProgress(0);
  }

  return (
    <StepShell {...shell} layout="center" eyebrow="Ta promesse" title={<>Avant d&apos;aller plus loin,</>} soft="fais-toi une promesse.">
      <blockquote className="mx-auto -mt-2 max-w-[34ch] text-balance font-display text-[17px] font-medium leading-[1.4] tracking-[-0.02em] text-ink-muted lg:text-[21px]">
        « Je me promets de ne plus abandonner mes projets en cours de route. D&apos;aller au bout de ce que je commence. Et de me donner les moyens
        de réussir. »
      </blockquote>
      <p className="mx-auto mt-3 max-w-[62ch] select-none text-balance font-body text-[13px] leading-[1.5] text-ink-faint">
        Tu ne t&apos;engages envers personne&nbsp;: c&apos;est une promesse que tu te fais <strong className="font-semibold text-ink-muted">à toi-même</strong>. Ni
        contrat, ni signature, ni obligation.
      </p>
      <button
        type="button"
        aria-label="Reste appuyé pour continuer"
        onPointerDown={press}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onKeyDown={(e) => {
          if ((e.key !== "Enter" && e.key !== " ") || e.repeat || done) return;
          e.preventDefault();
          begin();
        }}
        onKeyUp={release}
        onContextMenu={(e) => e.preventDefault()}
        className="relative mx-auto mt-[26px] flex size-[132px] touch-none select-none items-center justify-center rounded-full [-webkit-touch-callout:none]"
      >
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 136 136" aria-hidden>
          <circle cx="68" cy="68" r="62" fill="none" strokeWidth="3" className="stroke-white/[0.13]" />
          <circle
            cx="68"
            cy="68"
            r="62"
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            className="stroke-accent"
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - progress)}
          />
        </svg>
        {done ? (
          <Check className="size-14 text-accent" strokeWidth={2.5} />
        ) : (
          <span className="relative">
            <Fingerprint className="size-[68px] text-ink-faint" strokeWidth={1.5} />
            <Fingerprint
              aria-hidden
              className="absolute inset-0 size-[68px] text-accent-light"
              strokeWidth={1.5}
              style={{ clipPath: `inset(${(1 - progress) * 100}% 0 0 0)` }}
            />
          </span>
        )}
      </button>
      <p className="mt-[18px] select-none font-mono text-[11px] uppercase tracking-[0.16em] text-ink-faint">
        {done ? "Promesse faite" : "Reste appuyé pour continuer"}
      </p>
    </StepShell>
  );
}
