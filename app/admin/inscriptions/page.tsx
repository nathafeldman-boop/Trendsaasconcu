import type { Metadata } from "next";
import { Kpi, PageHead, PeriodTabs, periodFrom } from "@/components/admin/period-tabs";
import { dayName, loadDays, loadJourneys } from "@/lib/admin/load";
import { SIGNUP_FUNNEL } from "@/lib/admin/signup-funnel";
import { pct } from "@/lib/admin/visit-funnel";

export const metadata: Metadata = { title: "Inscriptions — Admin SaaSFounder", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SignupsPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const period = periodFrom((await searchParams).p);
  const [days, { journeys, rows }] = await Promise.all([loadDays(30), loadJourneys(period)]);
  const sum = (n: number) => days.slice(0, n).reduce((t, d) => t + d.signups, 0);
  const max = Math.max(1, ...days.slice(0, 14).map((d) => d.signups));

  // Where each sign-up is now: their furthest step.
  const furthest = (keys: string[]) => {
    let best = 0;
    SIGNUP_FUNNEL.forEach((s, i) => {
      if (s.keys.some((k) => keys.includes(k))) best = i;
    });
    return SIGNUP_FUNNEL[best];
  };
  const stops = rows.filter((r) => r.leavers.length > 0).sort((a, b) => b.leavers.length - a.leavers.length).slice(0, 6);

  return (
    <div>
      <PageHead title="Inscriptions" sub="Combien de comptes, chaque jour, et où en est chaque inscrit.">
        <PeriodTabs path="/admin/inscriptions" period={period} />
      </PageHead>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Aujourd'hui" value={String(days[0]?.signups ?? 0)} sub={days[0]?.visitors ? `${pct((days[0].signups / days[0].visitors) * 100)} des visiteurs` : undefined} />
        <Kpi label="Hier" value={String(days[1]?.signups ?? 0)} />
        <Kpi label="Avant-hier" value={String(days[2]?.signups ?? 0)} />
        <Kpi label="7 derniers jours" value={String(sum(7))} sub={`${(sum(7) / 7).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} par jour`} />
        <Kpi label="30 derniers jours" value={String(sum(30))} />
      </div>

      <section className="mt-8 glass-panel rounded-[18px] p-5">
        <h2 className="font-display text-[18px] font-semibold text-ink">Inscriptions par jour (14 jours)</h2>
        <div className="mt-4 flex h-40 items-end gap-1.5">
          {days
            .slice(0, 14)
            .reverse()
            .map((d) => (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
                <span className="font-body text-[11px] tabular-nums text-ink-muted">{d.signups}</span>
                <div className="w-full rounded-t-[6px] bg-accent" style={{ height: `${(d.signups / max) * 100}%`, minHeight: d.signups ? 4 : 1 }} />
                <span className="font-body text-[10px] text-ink-faint">{new Date(`${d.day}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "numeric" })}</span>
              </div>
            ))}
        </div>
      </section>

      <section className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="glass-panel rounded-[18px] p-5">
          <h2 className="font-display text-[18px] font-semibold text-ink">Où ils s&apos;arrêtent le plus</h2>
          <p className="mt-0.5 font-body text-[13px] text-ink-muted">Inscrits sur la période, par dernière étape atteinte.</p>
          <ul className="mt-3 flex flex-col gap-2 font-body text-[14px]">
            {stops.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3">
                <span className="text-ink">{r.label}</span>
                <span className="tabular-nums text-ink-muted">
                  <strong className="text-ink">{r.leavers.length}</strong> · {pct((r.leavers.length / Math.max(1, journeys.length)) * 100)}
                </span>
              </li>
            ))}
            {!stops.length && <li className="text-ink-muted">Pas d&apos;inscrit sur la période.</li>}
          </ul>
        </div>
        <div className="glass-panel rounded-[18px] p-5">
          <h2 className="font-display text-[18px] font-semibold text-ink">Les derniers inscrits</h2>
          <ul className="mt-3 flex max-h-[420px] flex-col gap-2 overflow-y-auto font-body text-[13px]">
            {journeys.slice(0, 60).map((j) => {
              const paid = j.keys.includes("payment_completed");
              return (
                <li key={j.user_id} className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate text-ink">
                    {j.first_name?.trim() || "—"} <span className="text-ink-faint">{j.email}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11.5px] ${paid ? "bg-emerald-500/15 text-emerald-400" : "bg-ink/[0.06] text-ink-muted"}`}>
                    {paid ? "a payé" : furthest(j.keys).label}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="mt-8 glass-panel overflow-x-auto rounded-[18px] p-5">
        <h2 className="font-display text-[18px] font-semibold text-ink">Jour par jour</h2>
        <table className="mt-3 w-full min-w-[520px] font-body text-[14px]">
          <thead className="text-left text-[12px] text-ink-faint">
            <tr>
              <th className="py-2 pr-3">Jour</th>
              <th className="py-2 pr-3">Visiteurs</th>
              <th className="py-2 pr-3">Inscrits</th>
              <th className="py-2 pr-3">Visite → inscrit</th>
              <th className="py-2">Payants</th>
            </tr>
          </thead>
          <tbody>
            {days.slice(0, 14).map((d, i) => (
              <tr key={d.day} className="border-t border-ink/10">
                <td className="py-2 pr-3 text-ink">{dayName(d.day, i)}</td>
                <td className="py-2 pr-3 tabular-nums text-ink-muted">{d.visitors}</td>
                <td className="py-2 pr-3 font-semibold tabular-nums text-ink">{d.signups}</td>
                <td className="py-2 pr-3 tabular-nums text-ink-muted">{d.visitors ? pct((d.signups / d.visitors) * 100) : "—"}</td>
                <td className="py-2 tabular-nums text-ink">{d.payments}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
