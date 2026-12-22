import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CopyLink } from "@/components/creators/copy-link";
import { CreatorsTable, PayrollPanel, RefreshViewsButton } from "@/components/admin/creators-admin";
import { creatorStats, postKind, splitSales, type PostKind } from "@/lib/creators/stats";
import { createAdminClient } from "@/lib/supabase/admin";
import { contestBoard, listCreatorAccounts } from "@/lib/creators/store";
import { Leaderboard } from "@/components/creators/leaderboard";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { CreatorVideos, SuspectVideos, type SuspectRow, type VideoRow } from "@/components/admin/creator-videos";
import { bonusLabel, formatEuros, formatViews, parisDay, videoWarnings, rateLabel, STREAK_BONUS_CENTS, payableCents } from "@/lib/creators/program";

export const metadata: Metadata = {
  title: "Créateurs — Admin SaaSFounder",
  robots: { index: false, follow: false },
};

/** SaaSFounder sales (cents, count) since `since`: only creators post, so they all come from their videos. */
async function salesSince(since: string | null) {
  const out = { cents: 0, count: 0, list: [] as { at: number; cents: number }[] };
  const admin = createAdminClient();
  if (!admin || !since) return out;
  const { data } = await admin.from("events").select("created_at, props").eq("name", "payment_completed").gte("created_at", since);
  for (const e of data ?? []) {
    const cents = Math.round(Number((e.props as { amount?: number } | null)?.amount ?? 0) * 100);
    out.cents += cents;
    out.count += 1;
    out.list.push({ at: Date.parse(e.created_at as string), cents });
  }
  return out;
}

/** Accounts created since the first creator video (only creators bring traffic). */
async function signupsSince(since: string | null) {
  const admin = createAdminClient();
  if (!admin || !since) return 0;
  const { count } = await admin.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", since).eq("is_admin", false);
  return count ?? 0;
}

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
  // Our RPM: what the creators cost us, and what we earn, per 1 000 views.
  // Sales are all SaaSFounder payments (not only the ones traced to a video).
  const firstVideo = creators.flatMap((c) => c.videos.map((v) => v.created_at)).sort()[0] ?? null;
  const [sales, signups] = await Promise.all([salesSince(firstVideo), signupsSince(firstVideo)]);
  const viewsAll = sum((c) => c.views);
  // Posted today and yesterday (Paris), and the views those videos have now.
  const today = parisDay(new Date());
  const yesterday = parisDay(new Date(new Date().getTime() - 86_400_000));
  const postsOn = (day: string) => creators.flatMap((c) => c.posts).filter((p) => p.counted && parisDay(p.postedAt) === day);
  const todayPosts = postsOn(today);
  const yesterdayPosts = postsOn(yesterday);
  // RPM per window, videos and carousels apart: money in over the window ÷
  // views of the posts published in it. The split of the money is an estimate.
  const nowMs = Date.parse(new Date().toISOString());
  const rpmPosts = creators
    .flatMap((c) => c.posts)
    .filter((p) => p.counted)
    .map((p) => ({ at: Date.parse(p.postedAt), views: p.views, kind: postKind(p) }));
  const splitList = splitSales(sales.list, rpmPosts);
  const rpmWindows = (kind: PostKind) =>
    [
      { label: "24 h", ms: 86_400_000 },
      { label: "7 jours", ms: 7 * 86_400_000 },
      { label: "30 jours", ms: 30 * 86_400_000 },
      { label: "Depuis le début", ms: Infinity },
    ].map((w) => {
      const from = nowMs - w.ms;
      const cents = splitList.filter((x) => x.at >= from).reduce((t, x) => t + x[kind], 0);
      const views = rpmPosts.filter((p) => p.kind === kind && p.at >= from).reduce((t, p) => t + p.views, 0);
      return { label: w.label, cents, views, rpm: views ? formatEuros(Math.round((cents / views) * 1000)) : "—" };
    });
  const rpmBlocks = [
    { title: "RPM créateurs (vidéos)", windows: rpmWindows("video") },
    { title: "RPM carrousels", windows: rpmWindows("carousel") },
  ];
  const headline = [
    { label: "Vidéos postées aujourd'hui", value: String(todayPosts.length), sub: `hier : ${yesterdayPosts.length}` },
    { label: "Vues des vidéos d'aujourd'hui", value: formatViews(todayPosts.reduce((t, p) => t + p.views, 0)), sub: `hier : ${formatViews(yesterdayPosts.reduce((t, p) => t + p.views, 0))}` },
    { label: "Inscrits pour 1 000 vues", value: viewsAll ? ((signups / viewsAll) * 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) : "—", sub: `${signups} inscrits` },
    { label: "Vues des créateurs", value: formatViews(viewsAll) },
    { label: `Argent généré (${sales.count} paiement${sales.count > 1 ? "s" : ""})`, value: formatEuros(sales.cents) },
  ];
  const totals = [
    { label: "Créateurs", value: String(creators.length) },
    { label: "Vidéos", value: String(sum((c) => c.videos.length)) },
    { label: "Vues comptées", value: formatViews(sum((c) => c.views)) },
    { label: "Total gagné", value: formatEuros(sum((c) => c.earnedCents)) },
    { label: "Déjà payé", value: formatEuros(sum((c) => c.paidCents)) },
    { label: "Reste à payer (arrondi)", value: formatEuros(sum((c) => payableCents(c.dueCents))) },
  ];

  const ranking = creators
    .map((c, i) => ({ c, s: stats[i] }))
    .sort((a, b) => b.c.views - a.c.views);
  const videoRows: VideoRow[] = creators
    .flatMap((c) => c.posts.map((post) => ({ creator: c.name, post })))
    .sort((a, b) => b.post.postedAt.localeCompare(a.post.postedAt));
  const topRows = [...videoRows].filter((r) => r.post.counted).sort((a, b) => b.post.views - a.post.views).slice(0, 25);
  const contestRows = creators
    .filter((c) => c.contest.rank !== null)
    .sort((a, b) => (a.contest.rank ?? 0) - (b.contest.rank ?? 0));
  // Worth a look: 4 000+ views, someone else's account, posted before joining, too fast.
  const suspects: SuspectRow[] = creators
    .flatMap((c) =>
      c.videos
        .filter((v) => v.status === "active" && !v.verified_at)
        .map((v) => {
          const reasons = videoWarnings(v, c.tiktok_handle);
          if (Number(v.views) >= 4000) reasons.push(`${formatViews(Number(v.views))} vues : à vérifier`);
          const posted = v.posted_at ?? v.created_at;
          if (new Date(posted).getTime() < new Date(c.created_at).getTime() - 86_400_000) reasons.push("Publiée avant que le créateur s'inscrive");
          return { id: v.id, creator: c.name, handle: c.tiktok_handle, url: v.url, platform: v.platform, views: Number(v.views), postedAt: posted, reasons };
        })
    )
    .filter((r) => r.reasons.length > 0)
    .sort((a, b) => b.views - a.views);
  const toPay = creators.filter((c) => payableCents(c.dueCents) > 0).length;
  const grid = (items: { label: string; value: string }[]) => (
    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {items.map((t) => (
        <div key={t.label} className="glass-panel rounded-[14px] p-4">
          <p className="font-body text-[12px] text-ink-faint">{t.label}</p>
          <p className="mt-1 font-display text-[20px] font-semibold text-ink">{t.value}</p>
        </div>
      ))}
    </div>
  );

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
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
            {headline.map((t: { label: string; value: string; sub?: string }) => (
              <div key={t.label} className="glass-panel rounded-[16px] p-5">
                <p className="font-body text-[13px] text-ink-faint">{t.label}</p>
                <p className="mt-1 font-display text-[30px] font-semibold text-ink">{t.value}</p>
                {t.sub && <p className="font-body text-[12px] text-ink-faint">{t.sub}</p>}
              </div>
            ))}
          </div>
          {rpmBlocks.map((block) => (
            <div key={block.title} className="mt-4 rounded-[18px] border-2 border-accent/50 bg-accent/[0.06] p-4">
              <p className="font-display text-[17px] font-semibold text-ink">{block.title}</p>
              <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {block.windows.map((w) => (
                  <div key={w.label} className="rounded-[14px] bg-canvas/60 p-4">
                    <p className="font-body text-[12px] text-ink-faint">{w.label}</p>
                    <p className="mt-1 font-display text-[28px] font-semibold tabular-nums text-accent">{w.rpm}</p>
                    <p className="font-body text-[12px] text-ink-muted">
                      {formatEuros(w.cents)} · {formatViews(w.views)} vues
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <p className="mt-2 font-body text-[12px] text-ink-faint">
            RPM : argent généré pour 1 000 vues. Répartition estimée : chaque paiement est partagé selon les vues des vidéos et des carrousels
            publiés dans les 3 jours d&apos;avant.
          </p>
          {firstVideo && (
            <p className="mt-2 font-body text-[12px] text-ink-faint">
              Depuis la première vidéo créateur, le {new Date(firstVideo).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" })}.
            </p>
          )}
        <AdminTabs
          tabs={[
            { id: "createurs", label: "👤 Créateurs", badge: String(creators.length), content: <CreatorsTable creators={creators} /> },
            {
              id: "concours",
              label: "🏆 Classement concours",
              content: (
                <>
                  <Leaderboard board={contestBoard(creators)} compact />
                  <h2 className="mt-8 font-display text-[20px] font-semibold text-ink">Concours · noms complets</h2>
                  {contestRows.length ? (
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full min-w-[520px] font-body text-[14px]">
                        <thead className="text-left text-[12px] text-ink-faint">
                          <tr>
                            <th className="py-2 pr-3">#</th>
                            <th className="py-2 pr-3">Créateur</th>
                            <th className="py-2 pr-3">Gagné pendant le concours</th>
                            <th className="py-2 pr-3">Prime</th>
                            <th className="py-2">Montant de la prime</th>
                          </tr>
                        </thead>
                        <tbody>
                          {contestRows.map((c) => (
                            <tr key={c.id} className="border-t border-ink/10">
                              <td className="py-2.5 pr-3 font-display font-bold text-ink">{c.contest.rank}</td>
                              <td className="py-2.5 pr-3 font-semibold text-ink">{c.name}</td>
                              <td className="py-2.5 pr-3 text-ink">{formatEuros(c.contest.earnedCents)}</td>
                              <td className="py-2.5 pr-3 text-ink-muted">{c.contest.prizePct ? `+${c.contest.prizePct} %` : "—"}</td>
                              <td className="py-2.5 text-ink">{c.contest.prizeCents ? formatEuros(c.contest.prizeCents) : "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="mt-3 font-body text-[14px] text-ink-muted">Personne n&apos;a encore gagné d&apos;argent depuis le début du concours.</p>
                  )}
                </>
              ),
            },
            {
              id: "classement",
              label: "📈 Classement général",
              content: (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] font-body text-[14px]">
                    <thead className="text-left text-[12px] text-ink-faint">
                      <tr>
                        <th className="py-2 pr-3">#</th>
                        <th className="py-2 pr-3">Créateur</th>
                        <th className="py-2 pr-3">Vues</th>
                        <th className="py-2 pr-3">Gagné</th>
                        <th className="py-2 pr-3">Posts 7 j</th>
                        <th className="py-2">Vues 7 j</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ranking.map(({ c, s }, i) => (
                        <tr key={c.id} className="border-t border-ink/10">
                          <td className="py-2.5 pr-3 font-display font-bold text-ink">{i + 1}</td>
                          <td className="py-2.5 pr-3 font-semibold text-ink">{c.name}</td>
                          <td className="py-2.5 pr-3 text-ink">{formatViews(c.views)}</td>
                          <td className="py-2.5 pr-3 text-ink">{formatEuros(c.earnedCents)}</td>
                          <td className="py-2.5 pr-3 text-ink-muted">{s.posts7d}</td>
                          <td className="py-2.5 text-ink-muted">{formatViews(s.views7d)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ),
            },
            { id: "verifier", label: "🚩 À vérifier", badge: suspects.length ? String(suspects.length) : undefined, content: <SuspectVideos rows={suspects} /> },
            { id: "videos", label: "🎬 Vidéos", badge: String(videoRows.length), content: <CreatorVideos rows={videoRows} /> },
            { id: "top", label: "🔥 Meilleures vidéos", content: <CreatorVideos rows={topRows} ranked /> },
            { id: "paie", label: "💸 À payer", badge: toPay ? String(toPay) : undefined, content: <PayrollPanel creators={creators} /> },
            {
              id: "stats",
              label: "📊 Stats",
              content: (
                <>
                  <h2 className="font-display text-[20px] font-semibold text-ink">Les 7 derniers jours</h2>
                  {grid(week)}
                  <h2 className="mt-8 font-display text-[20px] font-semibold text-ink">Depuis le début</h2>
                  {grid(totals)}
                </>
              ),
            },
          ]}
        />
        </>
      )}
    </div>
  );
}
