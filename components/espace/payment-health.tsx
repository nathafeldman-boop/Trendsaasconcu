"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { StripeHealth } from "@/lib/stripe/health";
import { Fix } from "@/components/espace/site-tab";

/** From the buy button to the money: what the member's own Stripe says is broken. */
export function PaymentHealth({ onUpdateKey, initial }: { onUpdateKey: () => void; initial?: StripeHealth }) {
  const [health, setHealth] = useState<StripeHealth | null>(initial ?? null);
  const [state, setState] = useState<"loading" | "done" | "error">(initial ? "done" : "loading");
  useEffect(() => {
    if (initial) return;
    let live = true;
    fetch("/api/stripe-sante")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((d: { health: StripeHealth | null }) => {
        if (!live) return;
        setHealth(d.health);
        setState("done");
      })
      .catch(() => live && setState("error"));
    return () => {
      live = false;
    };
  }, [initial]);

  if (state === "error" || (state === "done" && !health)) return null;
  return (
    <section className="glass-panel rounded-[24px] p-6 sm:p-8">
      <h2 className="font-display text-[20px] font-semibold text-ink">Tes clients arrivent à payer ?</h2>
      <p className="mt-1 font-body text-[14px] text-ink-muted">Ce que dit ton Stripe sur les 30 derniers jours.</p>
      {state === "loading" ? (
        <p className="mt-5 flex items-center gap-2 font-body text-[14px] text-ink-muted"><Loader2 className="size-4 animate-spin" /> On regarde…</p>
      ) : (
        <>
          {health!.checks.length > 0 && <div className="mt-5 flex flex-col divide-y divide-ink/8">{health!.checks.map((c) => <Fix key={c.id} check={c} />)}</div>}
          {health!.missing.length > 0 && (
            <p className="mt-4 font-body text-[14px] leading-relaxed text-ink-muted">
              Ta clé ne laisse pas voir : {health!.missing.join(", ")}.{" "}
              <button type="button" onClick={onUpdateKey} className="font-medium text-accent-light underline-offset-4 hover:underline">Ajouter ces droits</button>
            </p>
          )}
        </>
      )}
    </section>
  );
}
