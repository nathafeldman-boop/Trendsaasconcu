import type { Metadata } from "next";
import { Kpi, PageHead } from "@/components/admin/period-tabs";
import { dayName, loadDays, type DayStats } from "@/lib/admin/load";
import { pct } from "@/lib/admin/visit-funnel";

export const metadata: Metadata = { title: "Jours & périodes — Admin SaaSFounder", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const rate = (a: number, b: number) => (b ? (a / b) * 100 : null);

// A day is flagged when a rate falls well under its 30-day average.
function tone(value: number | null, avg: number | null) {
  if (value === null || avg === null || avg === 0) return "text-ink-muted";
  if (value >= avg * 0.9) return "text-emerald-400";
  if (value >= avg * 0.6) return "text-amber-400";
  return "text-red-400";
}

export default async function PeriodsPage() {
  const days = await loadDays(30);
  const total = (k: keyof DayStats) => days.reduce((t, d) => t + Number(d[k]), 0);
  const avg = {
    signup: rate(total("signups"), total("visitors")),
    click: rate(total("clicks"), total("pricing")),
    stripe: rate(total("stripe"), total("clicks")),
    pay: rate(total("payments"), total("stripe")),
  };
  const week = (from: number) => days.slice(from, from + 7);
  const sumOf = (rows: DayStats[], k: keyof DayStats) => rows.reduce((t, d) => t + Number(d[k]), 0);
  const thisWeek = week(0);
  const lastWeek = week(7);
  const trend = (k: keyof DayStats) => {
    const a = sumOf(thisWeek, k);
    const b = sumOf(lastWeek, k);
    return b ? `${a >= b ? "+" : ""}${Math.round(((a - b) / b) * 100)} % vs semaine d'avant` : "—";
  };
  // Simple estimate for the month: last 7 days' revenue pace × 30.
  const pace = (sumOf(thisWeek, "revenue") / 7) * 30;
  const bad = days.slice(0, 14).filter((d) => {
    const r = rate(d.payments, d.stripe);
    return d.stripe >= 3 && (r ?? 0) === 0;
  });

  return (
    <div>
      <PageHead title="Jours & périodes" sub="Chaque jour sur 30 jours. Les taux en rouge sont bien en dessous de la moyenne : c'est là qu'il y a eu un problème." />

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Visiteurs (7 j)" value={String(sumOf(thisWeek, "visitors"))} sub={trend("visitors")} />
        <Kpi label="Inscrits (7 j)" value={String(sumOf(thisWeek, "signups"))} sub={trend("signups")} />
        <Kpi label="Paiements (7 j)" value={String(sumOf(thisWeek, "payments"))} sub={trend("payments")} />
        <Kpi label="Estimation du mois" value={`${Math.round(pace).toLocaleString("fr-FR")} €`} sub="au rythme des 7 derniers jours" tone="accent" />
      </div>

      {bad.length > 0 && (
        <p className="mt-4 rounded-[14px] bg-red-500/10 px-4 py-3 font-body text-[14px] text-red-300">
          ⚠️ {bad.length} jour{bad.length > 1 ? "s" : ""} avec 3 pages Stripe ouvertes ou plus et aucun paiement : {bad.map((d) => dayName(d.day)).join(", ")}.
        </p>
      )}

      <div className="mt-6 glass-panel overflow-x-auto rounded-[18px] p-5">
        <table className="w-full min-w-[860px] font-body text-[13.5px]">
          <thead className="text-left text-[12px] text-ink-faint">
            <tr>
              <th className="py-2 pr-3">Jour</th>
              <th className="py-2 pr-3">Visiteurs</th>
              <th className="py-2 pr-3">Inscrits</th>
              <th className="py-2 pr-3">Visite → inscrit</th>
              <th className="py-2 pr-3">Formules vues</th>
              <th className="py-2 pr-3">Clic formule</th>
              <th className="py-2 pr-3">Stripe ouvert</th>
              <th className="py-2 pr-3">Payants</th>
              <th className="py-2 pr-3">Stripe → payé</th>
              <th className="py-2">CA</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d, i) => {
              const s = rate(d.signups, d.visitors);
              const c = rate(d.clicks, d.pricing);
              const p = rate(d.payments, d.stripe);
              return (
                <tr key={d.day} className="border-t border-ink/10">
                  <td className="py-2 pr-3 text-ink">{dayName(d.day, i)}</td>
                  <td className="py-2 pr-3 tabular-nums text-ink">{d.visitors}</td>
                  <td className="py-2 pr-3 tabular-nums text-ink">{d.signups}</td>
                  <td className={`py-2 pr-3 tabular-nums ${tone(s, avg.signup)}`}>{s === null ? "—" : pct(s)}</td>
                  <td className="py-2 pr-3 tabular-nums text-ink-muted">{d.pricing}</td>
                  <td className={`py-2 pr-3 tabular-nums ${tone(c, avg.click)}`}>
                    {d.clicks} {c !== null && <span className="text-[11px]">({pct(c)})</span>}
                  </td>
                  <td className="py-2 pr-3 tabular-nums text-ink-muted">{d.stripe}</td>
                  <td className="py-2 pr-3 font-semibold tabular-nums text-ink">{d.payments}</td>
                  <td className={`py-2 pr-3 tabular-nums ${tone(p, avg.pay)}`}>{p === null ? "—" : pct(p)}</td>
                  <td className="py-2 tabular-nums text-ink">{d.revenue ? `${d.revenue.toLocaleString("fr-FR")} €` : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-3 font-body text-[12px] text-ink-faint">
          Couleurs par rapport à la moyenne des 30 jours : vert ≥ 90 % de la moyenne, orange 60 à 90 %, rouge en dessous.
        </p>
      </div>
    </div>
  );
}
