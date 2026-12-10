import { keepColor, pct, type VisitRow } from "@/lib/admin/visit-funnel";

const PHASES: Record<string, string> = {
  visite: "Visite",
  questionnaire: "Questionnaire (avant le compte)",
  compte: "Création du compte",
  "après le compte": "Questionnaire (après le compte)",
  paiement: "Formules et paiement",
};

/** Each step with 3 rates: of visitors, of sign-ups, of the step before (coloured). */
export function VisitFunnelView({ rows }: { rows: VisitRow[] }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="mb-2 flex flex-wrap gap-4 font-body text-[12px] text-ink-faint">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-emerald-400" /> garde 85 % ou plus de l&apos;étape d&apos;avant</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-amber-400" /> 60 à 85 %</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-red-400" /> moins de 60 % : fuite</span>
      </div>
      {rows.map((r, i) => {
        const c = keepColor(r.ofPrevious);
        const head = i === 0 || rows[i - 1].phase !== r.phase ? PHASES[r.phase] : null;
        return (
          <div key={r.id}>
            {head && <p className="mb-1.5 mt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-faint first:mt-0">{head}</p>}
            <div className={`glass-panel rounded-[14px] px-4 py-3 ${i > 0 && r.ofPrevious < 60 && r.lost >= 3 ? "ring-1 ring-red-400/50" : ""}`}>
              <div className="flex items-baseline justify-between gap-3 font-body">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="w-6 shrink-0 text-right font-mono text-[12px] text-ink-faint">{i + 1}</span>
                  {i > 0 && <span className={`size-2.5 shrink-0 rounded-full ${c.dot}`} />}
                  <span className="truncate text-[15px] font-semibold text-ink">{r.label}</span>
                </span>
                <span className="shrink-0 font-display text-[18px] font-semibold tabular-nums text-ink">{r.reached}</span>
              </div>
              <div className="ml-8 mt-1.5 h-2 overflow-hidden rounded-full bg-ink/10">
                <div className={`h-full rounded-full ${i === 0 ? "bg-ink/40" : c.bar}`} style={{ width: `${Math.max(r.ofVisitors, r.reached ? 0.6 : 0)}%` }} />
              </div>
              <div className="ml-8 mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 font-body text-[12px] text-ink-muted">
                <span>{pct(r.ofVisitors)} des visiteurs</span>
                {r.ofSignups !== null && <span>{pct(r.ofSignups)} des inscrits</span>}
                {i > 0 && (
                  <span className={c.text}>
                    {pct(Math.min(r.ofPrevious, 100))} de l&apos;étape d&apos;avant{r.lost > 0 ? ` · −${r.lost}` : ""}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
