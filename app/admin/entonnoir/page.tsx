import type { Metadata } from "next";
import { Kpi, PageHead, PeriodTabs, periodFrom } from "@/components/admin/period-tabs";
import { VisitFunnelView } from "@/components/admin/visit-funnel-view";
import { SignupLeavers } from "@/components/admin/signup-leavers";
import { loadJourneys, loadVisitFunnel } from "@/lib/admin/load";
import { SIGNUP_INDEX, pct } from "@/lib/admin/visit-funnel";

export const metadata: Metadata = { title: "Entonnoir — Admin SaaSFounder", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function FunnelPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const period = periodFrom((await searchParams).p);
  const [rows, { rows: after }] = await Promise.all([loadVisitFunnel(period), loadJourneys(period)]);
  const visitors = rows[0].reached;
  const signups = rows[SIGNUP_INDEX].reached;
  const paid = rows[rows.length - 1].reached;
  const rate = (a: number, b: number) => (b ? pct((a / b) * 100) : "—");

  return (
    <div>
      <PageHead title="Entonnoir" sub="De la première visite au paiement, écran par écran. Chaque étape compte ceux qui l'ont atteinte ou sont allés plus loin.">
        <PeriodTabs path="/admin/entonnoir" period={period} />
      </PageHead>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Visiteurs" value={String(visitors)} />
        <Kpi label="Inscrits" value={String(signups)} sub={`${rate(signups, visitors)} des visiteurs`} />
        <Kpi label="Payants" value={String(paid)} />
        <Kpi label="Visite → payant" value={rate(paid, visitors)} tone="accent" />
        <Kpi label="Inscrit → payant" value={rate(paid, signups)} tone="accent" />
      </div>

      <section className="mt-8">
        <VisitFunnelView rows={rows} />
      </section>

      <section className="mt-10">
        <h2 className="font-display text-[22px] font-semibold text-ink">Après le compte : qui s&apos;arrête où</h2>
        <p className="mt-1 font-body text-[14px] text-ink-muted">Les comptes créés sur la période. Clique sur une étape pour voir les noms.</p>
        <div className="mt-4">
          <SignupLeavers rows={after} />
        </div>
      </section>
    </div>
  );
}
