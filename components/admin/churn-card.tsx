import type { Churn } from "@/lib/stripe/churn";

const eur = (n: number) => `${n.toLocaleString("fr-FR", { maximumFractionDigits: 0 })} €`;

/** Who leaves, and who is about to. */
export function ChurnCard({ churn }: { churn: Churn }) {
  return (
    <section className="mt-4 rounded-[20px] border border-ink/12 bg-ink/[0.03] p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="font-display text-[20px] font-semibold text-ink">Churn</h2>
        <p className="font-body text-[13.5px] text-ink-muted">{churn.active} abonné{churn.active > 1 ? "s" : ""} en ce moment, {eur(churn.mrr)} de vrai MRR</p>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {churn.windows.map((w) => (
          <div key={w.days} className="rounded-[14px] bg-canvas/60 p-4">
            <p className="font-body text-[12.5px] text-ink-faint">{w.days} derniers jours</p>
            <p className="mt-1 font-display text-[30px] font-semibold tabular-nums text-ink">{w.rate === null ? "—" : `${w.rate.toLocaleString("fr-FR")} %`}</p>
            <p className="font-body text-[12.5px] leading-relaxed text-ink-muted">
              {w.lost} parti{w.lost > 1 ? "s" : ""} sur {w.base} client{w.base > 1 ? "s" : ""}
              {w.lost > 0 && ` : ${w.canceled} résilié${w.canceled > 1 ? "s" : ""}, ${w.unpaid} impayé${w.unpaid > 1 ? "s" : ""}`}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-1.5 font-body text-[14px] leading-relaxed text-ink">
        {churn.leaving > 0 && <p><b className="font-semibold text-amber-300">{churn.leaving} vont partir</b> : ils ont résilié et gardent l&apos;accès jusqu&apos;à la fin de leur période ({eur(churn.leavingMrr)} de MRR).</p>}
        {churn.unpaid > 0 && <p><b className="font-semibold text-amber-300">{churn.unpaid} à récupérer</b> : paiement refusé au renouvellement, la relance quotidienne tourne.</p>}
        {churn.reasons.length > 0 && <p className="text-ink-muted">Raisons données en partant : {churn.reasons.map((r) => `${r.reason.toLowerCase()} (${r.n})`).join(", ")}.</p>}
      </div>
      <p className="mt-3 font-body text-[12.5px] leading-relaxed text-ink-faint">
        Churn = clients partis ÷ clients abonnés à un moment de la période. Un renouvellement refusé compte comme un départ. L&apos;offre à vie n&apos;est pas comptée.
        {churn.windows.at(-1)!.base < 30 && " Avec si peu de clients, un seul départ fait beaucoup bouger le chiffre."}
      </p>
    </section>
  );
}
