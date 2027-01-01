"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COACH_PACKS, type CoachPackId } from "@/lib/coach/packs";
import { cn } from "@/lib/utils";

/** More coach questions, paid once. */
export function CoachPacks({ empty }: { empty: boolean }) {
  const [chosen, setChosen] = useState<CoachPackId>("p50");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const pack = COACH_PACKS.find((p) => p.id === chosen)!;

  async function pay() {
    setBusy(true);
    setError(false);
    try {
      const res = await fetch("/api/coach/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pack: chosen, termsAccepted: true }) });
      const data = await res.json();
      if (data.url) return window.location.assign(data.url);
      setError(true);
    } catch {
      setError(true);
    }
    setBusy(false);
  }

  return (
    <section aria-label="Ajouter des questions" className="mt-6 rounded-[22px] border border-accent/40 bg-accent/[0.08] p-5 sm:p-7">
      <h2 className="font-display text-[22px] font-semibold leading-tight text-ink">{empty ? "Continue avec ton coach" : "Ajoute des questions"}</h2>
      <p className="mt-1.5 font-body text-[14.5px] leading-relaxed text-ink-muted">
        {empty ? "Tes questions du mois sont utilisées, elles reviennent le 1er. Pour ne pas attendre, prends un pack." : "Elles servent quand tes questions du mois sont finies, et ne s'effacent pas le 1er."}
      </p>
      <div role="radiogroup" aria-label="Pack de questions" className="mt-5 grid gap-2.5 sm:grid-cols-3">
        {COACH_PACKS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={chosen === p.id}
            onClick={() => setChosen(p.id)}
            className={cn("flex items-center justify-between gap-3 rounded-[18px] border-2 p-4 text-left transition-colors sm:flex-col sm:items-start", chosen === p.id ? "border-accent bg-canvas" : "border-ink/10 bg-canvas/40 hover:border-ink/25")}
          >
            <span>
              <span className="block font-body text-[15px] font-semibold text-ink">{p.questions} questions</span>
              <span className="block font-body text-[13px] text-ink-muted">{p.each}</span>
            </span>
            <b className="whitespace-nowrap font-display text-[26px] font-semibold text-ink">{p.price}</b>
          </button>
        ))}
      </div>
      <Button onClick={pay} disabled={busy} showArrow={false} className="mt-4 w-full">
        {busy ? <Loader2 className="size-5 animate-spin" /> : `Ajouter ${pack.questions} questions · ${pack.price}`}
      </Button>
      {error && <p role="alert" className="mt-2 font-body text-[14px] text-red-400">La page de paiement ne s&apos;est pas ouverte. Réessaie.</p>}
      <p className="mt-3 font-body text-[12.5px] leading-relaxed text-ink-muted">
        Un seul paiement, sans abonnement. Utilisables tant que ta formule 3 mois est active. En payant, tu acceptes les{" "}
        <Link href="/conditions" className="underline underline-offset-2 hover:text-ink">CGV</Link>, tu demandes l&apos;accès immédiat et tu renonces au délai de rétractation de 14 jours.
      </p>
    </section>
  );
}
