"use client";

import { useEffect, useState } from "react";
import { PayoutForm } from "@/components/creators/payout-form";

/**
 * Shown over the creator's page when there is no PayPal on file: we only pay
 * by PayPal, so without one they can't receive what they earned.
 */
export function PaypalPrompt({ token, firstName, dueLabel, oldMethod }: { token: string; firstName: string; dueLabel: string | null; oldMethod: string | null }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setOpen(true), 400);
    return () => window.clearTimeout(id);
  }, []);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[150] flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-labelledby="paypal-title">
      <div className="w-full max-w-md rounded-[24px] border border-amber-300/50 bg-canvas p-6 shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
        <p className="text-[40px] leading-none">💸</p>
        <h2 id="paypal-title" className="mt-3 font-display text-[26px] font-semibold leading-tight text-ink">
          {firstName}, ajoute ton PayPal pour être payé
        </h2>
        <p className="mt-2 font-body text-[15px] leading-relaxed text-ink-muted">
          On paie désormais <strong className="text-ink">uniquement par PayPal</strong>, tous les dimanches.
          {oldMethod ? ` Tu avais indiqué ${oldMethod} : on ne peut plus te payer comme ça.` : ""}
          {dueLabel ? (
            <>
              {" "}
              Tu as <strong className="text-accent">{dueLabel}</strong> qui t&apos;attendent : sans PayPal, on ne peut pas te les envoyer.
            </>
          ) : (
            " Sans PayPal, on ne peut pas t'envoyer tes gains."
          )}
        </p>
        <div className="mt-5">
          <PayoutForm token={token} initialDetails="" />
        </div>
        <button type="button" onClick={() => setOpen(false)} className="mt-3 w-full font-body text-[13px] text-ink-faint hover:text-ink">
          Plus tard
        </button>
      </div>
    </div>
  );
}
