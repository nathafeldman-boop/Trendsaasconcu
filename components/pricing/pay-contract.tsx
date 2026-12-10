"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Fingerprint, Loader2, ShieldCheck, X } from "lucide-react";

// Between the plan and Stripe: a short contract they sign with their thumb.
// Holding the print until the ring fills opens the payment; letting go early
// resets it. The payment page is never opened "for nothing".

const HOLD_MS = 1500;
const RING = 2 * Math.PI * 62;

export function PayContract({
  price,
  period,
  loading,
  error,
  onSigned,
  onClose,
}: {
  price: string;
  /** "par mois", "tous les 3 mois", "une fois"… */
  period: string;
  loading: boolean;
  error: string | null;
  onSigned: () => void;
  onClose: () => void;
}) {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const start = useRef<number | null>(null);
  const frame = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    },
    []
  );

  // A failed checkout lets them sign again.
  const signed = done && !error;

  function tick(now: number) {
    if (start.current === null) return;
    const p = Math.min(1, (now - start.current) / HOLD_MS);
    setProgress(p);
    if (p >= 1) {
      start.current = null;
      setDone(true);
      navigator.vibrate?.([30, 40, 60]);
      window.setTimeout(onSigned, 500);
      return;
    }
    frame.current = requestAnimationFrame(tick);
  }

  function press(e: React.PointerEvent) {
    if (signed || loading) return;
    e.preventDefault();
    setDone(false);
    navigator.vibrate?.(15);
    start.current = performance.now();
    frame.current = requestAnimationFrame(tick);
  }

  function release() {
    if (start.current === null) return;
    start.current = null;
    if (frame.current) cancelAnimationFrame(frame.current);
    setProgress(0);
  }

  const amount = period === "une fois" ? `${price} (paiement unique)` : `${price} ${period}`;
  const clauses = [
    <>
      Je paie <strong>{amount}</strong>.
    </>,
    <>Je vais jusqu&apos;au bout, sans abandonner en cours de route.</>,
    <>Je développe mon business et j&apos;applique la méthode chaque jour.</>,
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[400] overflow-y-auto bg-white text-black"
    >
      <motion.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 24, opacity: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto flex min-h-[100dvh] w-full max-w-md flex-col justify-center px-6 pb-10 pt-16"
      >
        <p className="absolute left-6 top-5 font-display text-[20px] font-bold tracking-[-0.03em]">SaaSFounder.fr</p>
        <button type="button" onClick={onClose} aria-label="Fermer" className="absolute right-5 top-4 flex size-10 items-center justify-center rounded-full bg-black/5">
          <X className="size-4" />
        </button>

        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-black/50">Ton contrat</p>
        <h2 className="mt-1.5 font-display text-[30px] font-bold leading-[1.1] tracking-[-0.03em]">Avant d&apos;ouvrir le paiement, tu t&apos;engages.</h2>

        <div className="mt-5 rounded-[18px] border border-black/10 bg-[#fafaf7] p-4">
          <p className="font-body text-[13px] font-semibold text-black/60">En ouvrant ce paiement, je m&apos;engage :</p>
          <ul className="mt-3 flex flex-col gap-2.5">
            {clauses.map((c, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + i * 0.12 }}
                className="flex items-start gap-2.5 font-body text-[15px] leading-snug"
              >
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-black text-white">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                <span>{c}</span>
              </motion.li>
            ))}
          </ul>
        </div>

        <div className="mt-3 flex items-start gap-3 rounded-[16px] bg-[#ecfdf3] p-4">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#15803d]" />
          <p className="font-body text-[14px] leading-snug text-[#14532d]">
            <strong>Garantie 48 h :</strong> pas de résultat sous 48 h, tu es remboursé en totalité.{" "}
            <Link href="/remboursement" className="underline underline-offset-2">
              Conditions
            </Link>
          </p>
        </div>

        <div className="mt-6 flex flex-col items-center">
          <button
            type="button"
            aria-label="Maintiens ton pouce pour signer et payer"
            onPointerDown={press}
            onPointerUp={release}
            onPointerLeave={release}
            onPointerCancel={release}
            onContextMenu={(e) => e.preventDefault()}
            className="relative flex size-32 touch-none select-none items-center justify-center rounded-full [-webkit-touch-callout:none]"
          >
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 136 136" aria-hidden>
              <circle cx="68" cy="68" r="62" fill="none" strokeWidth="5" stroke="rgba(0,0,0,0.1)" />
              <circle
                cx="68"
                cy="68"
                r="62"
                fill="none"
                strokeWidth="5"
                strokeLinecap="round"
                stroke={signed ? "#16a34a" : "#000"}
                strokeDasharray={RING}
                strokeDashoffset={RING * (1 - (signed ? 1 : progress))}
              />
            </svg>
            <motion.span
              animate={signed ? { scale: [1, 1.15, 1] } : progress > 0 ? { scale: 0.94 } : { scale: [1, 1.05, 1] }}
              transition={signed || progress > 0 ? { duration: 0.35 } : { duration: 1.6, repeat: Infinity }}
              className={`flex size-[88px] items-center justify-center rounded-full ${signed ? "bg-[#16a34a] text-white" : "bg-black text-white"}`}
            >
              {signed && loading ? (
                <Loader2 className="size-10 animate-spin" />
              ) : signed ? (
                <Check className="size-12" strokeWidth={3} />
              ) : (
                <Fingerprint className="size-12" strokeWidth={1.5} />
              )}
            </motion.span>
          </button>
          <p className="mt-3 text-center font-body text-[14px] font-semibold">
            {signed ? "C'est signé. Ouverture du paiement…" : progress > 0 ? "Garde ton pouce appuyé…" : "Maintiens ton pouce sur l'empreinte pour signer"}
          </p>
          {error && <p className="mt-2 text-center font-body text-[13px] text-red-600">{error}</p>}
        </div>
      </motion.div>
    </motion.div>
  );
}
