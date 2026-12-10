import type { Metadata } from "next";
import Link from "next/link";
import { Kpi, PageHead, PeriodTabs, periodFrom } from "@/components/admin/period-tabs";
import { loadVisitFunnel } from "@/lib/admin/load";
import { keepColor, pct, type VisitRow } from "@/lib/admin/visit-funnel";

export const metadata: Metadata = { title: "Bottleneck — Admin SaaSFounder", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// What to do about each kind of leak, and where to act.
function advice(r: VisitRow): { what: string; href: string; cta: string } {
  if (r.id === "visit") return { what: "Pas assez de monde en haut de l'entonnoir : il faut ramener du trafic.", href: "/admin/createurs", cta: "Pousser les créateurs" };
  if (r.id === "checkout") return { what: "Ils voient les formules mais ne cliquent pas : prix, confiance ou offre pas assez claire.", href: "/tarifs", cta: "Voir la page des formules" };
  if (r.id === "stripe") return { what: "Ils cliquent mais la page Stripe ne s'ouvre pas : compte, chargement ou hésitation.", href: "/admin/periodes", cta: "Voir les jours" };
  if (r.id === "paid") return { what: "Ils ouvrent Stripe et ne paient pas : carte refusée, pas de carte, ou doute de dernière seconde. Les rappels e-mail récupèrent une partie.", href: "/admin/periodes", cta: "Voir les jours" };
  if (r.phase === "questionnaire" || r.phase === "après le compte") return { what: "Cet écran du questionnaire fait partir des gens : trop long, pas clair, ou pas convaincant.", href: "/commencer", cta: "Refaire le questionnaire" };
  if (r.phase === "compte") return { what: "La création de compte bloque : formulaire, Google, ou peur de donner son e-mail.", href: "/inscription", cta: "Tester l'inscription" };
  return { what: "", href: "/admin/entonnoir", cta: "Voir l'entonnoir" };
}

export default async function BottleneckPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const period = periodFrom((await searchParams).p);
  const rows = await loadVisitFunnel(period);
  const visitors = rows[0].reached;
  const leaks = rows
    .slice(1)
    .filter((r) => r.lost > 0)
    .sort((a, b) => b.lost - a.lost)
    .slice(0, 5);
  const paid = rows[rows.length - 1].reached;

  return (
    <div>
      <PageHead title="Bottleneck" sub="Les étapes qui font perdre le plus de monde, de la plus grave à la moins grave, avec quoi faire.">
        <PeriodTabs path="/admin/bottleneck" period={period} />
      </PageHead>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Kpi label="Visiteurs" value={String(visitors)} sub="le haut de l'entonnoir" tone={visitors < 100 ? "warn" : undefined} />
        <Kpi label="Payants" value={String(paid)} />
        <Kpi label="Visite → payant" value={visitors ? pct((paid / visitors) * 100) : "—"} tone="accent" />
      </div>

      <div className="mt-6 flex flex-col gap-3">
        {[rows[0], ...leaks].map((r, i) => {
          const a = advice(r);
          const c = keepColor(r.ofPrevious);
          return (
            <div key={r.id} className={`glass-panel rounded-[18px] p-5 ${i === 1 ? "ring-2 ring-red-400/60" : ""}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p className="font-display text-[20px] font-semibold text-ink">
                  {i === 0 ? "🚦 Trafic" : `${i === 1 ? "🔥" : "⚠️"} ${r.label}`}
                </p>
                <p className="font-body text-[14px] tabular-nums text-ink-muted">
                  {i === 0 ? (
                    <>
                      <strong className="text-ink">{r.reached}</strong> visiteurs sur {period === 1 ? "24 h" : `${period} jours`}
                    </>
                  ) : (
                    <>
                      <strong className="text-red-400">−{r.lost}</strong> personnes · <span className={c.text}>{pct(r.ofPrevious)} gardés</span>
                    </>
                  )}
                </p>
              </div>
              <p className="mt-2 font-body text-[15px] text-ink">{a.what}</p>
              <Link href={a.href} className="mt-3 inline-flex rounded-full bg-ink px-4 py-2 font-body text-[13px] font-semibold text-canvas">
                {a.cta} →
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
