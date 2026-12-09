import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CopyLink } from "@/components/creators/copy-link";
import { CreatorsTable, PayrollPanel, RefreshViewsButton } from "@/components/admin/creators-admin";
import { creatorStats } from "@/lib/creators/stats";
import { contestBoard, listCreatorAccounts } from "@/lib/creators/store";
import { Leaderboard } from "@/components/creators/leaderboard";
import { bonusLabel, formatEuros, formatViews, rateLabel, STREAK_BONUS_CENTS, payableCents } from "@/lib/creators/program";

export const metadata: Metadata = {
  title: "Créateurs — Admin SaaSFounder",
  robots: { index: false, follow: false },
};

export default async function CreatorsAdminPage() {
  let creators: Awaited<ReturnType<typeof listCreatorAccounts>> = [];
  let setupError = false;
  try {
    creators = await listCreatorAccounts();
  } catch {
    setupError = true;
  }

  const sum = (pick: (c: (typeof creators)[number]) => number) => creators.reduce((total, c) => total + pick(c), 0);
  const stats = creators.map((c) => creatorStats(c));
  const sumStats = (pick: (s: (typeof stats)[number]) => number) => stats.reduce((total, s) => total + pick(s), 0);
  const views7d = sumStats((s) => s.views7d);
  const earned7d = sumStats((s) => s.earned7dCents);
  const week = [
    { label: "Actifs cette semaine", value: `${stats.filter((s) => s.posts7d > 0).length} / ${creators.length}` },
    { label: "Ont posté aujourd'hui", value: String(stats.filter((s) => s.postsToday > 0).length) },
    { label: "Posts 7 j", value: String(sumStats((s) => s.posts7d)) },
    { label: "Vues 7 j", value: formatViews(views7d) },
    { label: "Coût 7 j", value: formatEuros(earned7d) },
    { label: "Coût / 1 000 vues", value: views7d ? formatEuros(Math.round((earned7d / views7d) * 1000)) : "—" },
  ];
  const totals = [
    { label: "Créateurs", value: String(creators.length) },
    { label: "Vidéos", value: String(sum((c) => c.videos.length)) },
    { label: "Vues comptées", value: formatViews(sum((c) => c.views)) },
    { label: "Total gagné", value: formatEuros(sum((c) => c.earnedCents)) },
    { label: "Déjà payé", value: formatEuros(sum((c) => c.paidCents)) },
    { label: "Reste à payer (arrondi)", value: formatEuros(sum((c) => payableCents(c.dueCents))) },
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-6 sm:px-8">
      <Link href="/admin" className="inline-flex items-center gap-1.5 font-body text-[13px] text-ink-muted hover:text-ink">
        <ArrowLeft className="size-3.5" /> Admin
      </Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Créateurs</h1>
          <p className="mt-1 font-body text-ink-muted">{rateLabel()} · bonus par vidéo : {bonusLabel()} · série : {formatEuros(STREAK_BONUS_CENTS)} par mois complet · vues relues toutes les 10 minutes.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CopyLink path="/createurs" label="Copier le lien d'inscription" />
          <RefreshViewsButton />
        </div>
      </div>

      {setupError ? (
        <p className="mt-8 rounded-[14px] border border-red-400/40 p-4 font-body text-[14px] text-red-300">
          Les tables créateurs n&apos;existent pas encore : colle le fichier supabase/migrations/0019_creators.sql dans l&apos;éditeur SQL de
          Supabase.
        </p>
      ) : (
        <>
          <section className="mt-6">
            <CreatorsTable creators={creators} />
          </section>

          <Leaderboard board={contestBoard(creators)} compact />

          <h2 className="mt-10 font-display text-[20px] font-semibold text-ink">Depuis le début</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {totals.map((t) => (
              <div key={t.label} className="glass-panel rounded-[14px] p-4">
                <p className="font-body text-[12px] text-ink-faint">{t.label}</p>
                <p className="mt-1 font-display text-[20px] font-semibold text-ink">{t.value}</p>
              </div>
            ))}
          </div>
          <h2 className="mt-8 font-display text-[20px] font-semibold text-ink">Les 7 derniers jours</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {week.map((t) => (
              <div key={t.label} className="glass-panel rounded-[14px] p-4">
                <p className="font-body text-[12px] text-ink-faint">{t.label}</p>
                <p className="mt-1 font-display text-[20px] font-semibold text-ink">{t.value}</p>
              </div>
            ))}
          </div>

          <section id="paie" className="mt-10">
            <h2 className="font-display text-[20px] font-semibold text-ink">💸 Paie du dimanche</h2>
            <div className="mt-3">
              <PayrollPanel creators={creators} />
            </div>
          </section>

        </>
      )}
    </div>
  );
}
