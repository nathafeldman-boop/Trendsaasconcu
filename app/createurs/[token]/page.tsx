import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Logo } from "@/components/ui/logo";
import { AddMissingLink, AddVideoForm } from "@/components/creators/add-video-form";
import { AddressKit } from "@/components/creators/address-kit";
import { CopyLink } from "@/components/creators/copy-link";
import { PayoutForm } from "@/components/creators/payout-form";
import { PaypalPrompt } from "@/components/creators/paypal-prompt";
import { InstagramForm } from "@/components/creators/instagram-form";
import { InstagramViewsForm } from "@/components/creators/instagram-views-form";
import { EmailForm } from "@/components/creators/email-form";
import { RememberCreator } from "@/components/creators/creator-login";
import { getCreatorWithBoard } from "@/lib/creators/store";
import { Leaderboard } from "@/components/creators/leaderboard";
import { CreatorsFeed } from "@/components/creators/creators-feed";
import { CreatorGuide } from "@/components/creators/creator-guide";
import { CREATORS_DISCORD_URL, RATE_CENTS_PER_1000_VIEWS, boostDayLabel, upcomingBoost, bonusCents, bonusLabel, formatEuros, formatViews, payoutLabel, rateLabel, STREAK_BONUS_CENTS, STREAK_JOKERS_PER_MONTH, hasPaypal } from "@/lib/creators/program";

export const metadata: Metadata = {
  title: "Mon espace créateur — SaaSFounder",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

function ago(iso: string | null) {
  if (!iso) return "en attente";
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `il y a ${hours} h` : `il y a ${Math.round(hours / 24)} j`;
}

export default async function CreatorAccountPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ bienvenue?: string }>;
}) {
  const { token } = await params;
  const welcome = (await searchParams).bienvenue === "1";
  const found = await getCreatorWithBoard(token);
  if (!found) notFound();
  const { creator, board, feed } = found;

  const boost = upcomingBoost();
  const stats = [
    { label: "Vues comptées", value: formatViews(creator.views) },
    { label: "Gagné", value: formatEuros(creator.earnedCents) },
    { label: "Déjà payé", value: formatEuros(creator.paidCents) },
    { label: "À recevoir", value: formatEuros(creator.dueCents), strong: true },
  ];

  return (
    <main className="mx-auto max-w-2xl px-5 pb-20 pt-6">
      <RememberCreator token={creator.token} />
      <div className="flex items-center justify-between">
        <Link href="/" className="inline-flex">
          <Logo />
        </Link>
        <CopyLink path={`/createurs/${creator.token}`} />
      </div>

      {welcome && (
        <div className="mt-8 rounded-[16px] border border-accent/40 bg-accent/10 p-4 font-body text-[14px] leading-relaxed text-ink">
          <strong>Bienvenue {creator.name.split(" ")[0]} !</strong> Cette page est ton espace perso : ajoute-la à tes favoris ou copie
          le lien. C&apos;est grâce à lui que tu retrouves tes vues et tes gains.
        </div>
      )}

      {!hasPaypal(creator) && (
        <>
          <PaypalPrompt
            token={creator.token}
            firstName={creator.name.split(" ")[0] || creator.name}
            dueLabel={creator.dueCents > 0 ? formatEuros(creator.dueCents) : null}
            oldMethod={creator.payout_method ? payoutLabel(creator.payout_method) : null}
          />
          <section id="paypal" className="mt-8 rounded-[20px] border-2 border-amber-300/60 bg-amber-300/10 p-5">
            <h2 className="font-display text-[22px] font-semibold leading-tight text-ink">💸 Ajoute ton e-mail PayPal pour être payé</h2>
            <p className="mb-4 mt-1.5 font-body text-[14px] leading-relaxed text-ink-muted">
              On paie uniquement par PayPal, tous les dimanches.
              {creator.payout_method ? ` Tu avais indiqué ${payoutLabel(creator.payout_method)} : on ne peut plus te payer comme ça.` : ""}
              {creator.dueCents > 0 ? ` Tu as ${formatEuros(creator.dueCents)} qui t'attendent.` : ""}
            </p>
            <PayoutForm token={creator.token} initialDetails="" />
          </section>
        </>
      )}

      <p className="mt-10 font-mono text-[11px] uppercase tracking-[0.25em] text-accent">Espace créateur · TikTok @{creator.tiktok_handle}
        {creator.instagram_handle && ` · Instagram @${creator.instagram_handle}`}
      </p>
      <h1 className="mt-2 font-display text-[32px] font-semibold tracking-[-0.04em] text-ink">Tes vues et tes gains</h1>
      <a href="#guide" className="mt-3 inline-flex items-center gap-2 rounded-full bg-accent/15 px-4 py-2 font-body text-[14px] font-semibold text-ink hover:bg-accent/25">
        📘 Lire le guide créateur
      </a>
      <p className="mt-1 font-body text-[14px] text-ink-muted">
        {rateLabel()} · vues mises à jour toutes les 10 minutes · paiement : {payoutLabel(creator.payout_method)}
      </p>
      <p className="mt-1 font-body text-[13px] text-accent">
        Bonus par vidéo : {bonusLabel()}. Série : {formatEuros(STREAK_BONUS_CENTS)} si tu publies au moins une vidéo chaque jour du mois ({STREAK_JOKERS_PER_MONTH} jokers par mois si tu rates un jour).
      </p>

      {boost && (
        <div className="mt-6 rounded-[16px] border border-accent/50 bg-accent/10 p-4 font-body text-[14px] leading-relaxed text-ink">
          <p className="font-display text-[17px] font-semibold text-accent">
            🚀 {boost.today ? "Jour boosté aujourd'hui" : `Jour boosté ${boostDayLabel(boost.day)}`} : {formatEuros(boost.cents)} les 1 000 vues
          </p>
          <p className="mt-1">
            {boost.today ? "Aujourd'hui" : "Ce jour-là"} (de minuit à minuit, heure de Paris), à partir de ta 2e vidéo (hors carrousels), chaque vidéo publiée est
            payée {formatEuros(boost.cents)} au lieu de {formatEuros(RATE_CENTS_PER_1000_VIEWS)} les 1 000 vues, sur toutes ses vues, pour toujours. La
            1re reste à {formatEuros(RATE_CENTS_PER_1000_VIEWS)}. Poste un max de vidéos ce jour-là !
          </p>
        </div>
      )}

      <Leaderboard board={board} meId={creator.id} />
      <CreatorsFeed latest={feed.latest} top={feed.top} />
      <CreatorGuide />

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="glass-panel rounded-[16px] p-4">
            <p className="font-body text-[12px] text-ink-faint">{s.label}</p>
            <p className={`mt-1 font-display text-[22px] font-semibold ${s.strong ? "text-accent" : "text-ink"}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {!creator.email && (
        <section className="mt-6 rounded-[16px] border border-amber-400/40 bg-amber-400/[0.07] p-4">
          <p className="font-body text-[15px] font-semibold text-ink">📩 Ajoute ton email pour ne jamais casser ta série</p>
          <p className="mb-3 mt-1 font-body text-[13px] leading-relaxed text-ink-muted">
            On te rappelle de poster (3 fois par jour maximum, seulement les jours où tu n&apos;as pas encore posté). Tu peux arrêter
            les rappels en un clic.
          </p>
          <EmailForm token={creator.token} initial={null} />
        </section>
      )}

      <a
        href={CREATORS_DISCORD_URL}
        target="_blank"
        rel="noreferrer"
        className="mt-6 flex items-center gap-4 rounded-[16px] border border-[#5865F2]/50 bg-[#5865F2]/15 p-4 transition-colors hover:bg-[#5865F2]/25"
      >
        <svg viewBox="0 0 24 24" className="size-9 shrink-0 fill-[#8891f7]" aria-hidden>
          <path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.6 1.3a18.4 18.4 0 0 0-5.5 0L8.6 3a19.7 19.7 0 0 0-4.9 1.5C.6 9 0 13.6.3 18.1a19.9 19.9 0 0 0 6 3l1.3-2.1a12.9 12.9 0 0 1-2-1l.5-.4a14.2 14.2 0 0 0 12 0l.5.4c-.6.4-1.3.7-2 1l1.3 2.1a19.8 19.8 0 0 0 6-3c.5-5.2-.8-9.7-3.6-13.7ZM8.5 15.4c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Zm7 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4Z" />
        </svg>
        <span className="flex-1">
          <span className="block font-body text-[15px] font-semibold text-ink">Rejoins le Discord des créateurs</span>
          <span className="block font-body text-[13px] leading-snug text-ink-muted">
            Les vidéos qui marchent, des idées chaque jour et les réponses à tes questions.
          </span>
        </span>
        <span className="shrink-0 rounded-full bg-[#5865F2] px-3.5 py-2 font-body text-[13px] font-semibold text-white">Rejoindre</span>
      </a>

      <AddressKit
        tiktok={creator.tiktok_handle}
        instagram={creator.instagram_handle}
      />

      <section id="ajouter" className="glass-panel mt-6 rounded-[20px] border border-accent/30 p-5">
        <h2 className="font-body text-[17px] font-semibold text-ink">Ajouter une vidéo</h2>
        <p className="mb-4 mt-1 font-body text-[13px] leading-relaxed text-ink-muted">
          Une vidéo = une carte. Tu postes la même vidéo sur TikTok et sur Instagram ? Colle les deux liens ensemble : on paie la
          plateforme qui fait le plus de vues (on n&apos;additionne pas). Si tu ne colles qu&apos;un lien, on te demandera si c&apos;est
          un doublon.
        </p>
        <AddVideoForm
          token={creator.token}
          lonePosts={creator.posts
            .filter((p) => Boolean(p.tiktok) !== Boolean(p.instagram))
            .map((p) => ({ key: p.key, platform: p.tiktok ? "tiktok" : "instagram", date: p.postedAt, views: p.views }))}
        />
        <p className="mt-3 font-body text-[12px] leading-relaxed text-ink-faint">
          TikTok : vues lues automatiquement toutes les 10 minutes, depuis n&apos;importe lequel de tes comptes. Instagram : Instagram ne
          partage pas les vues, alors indique-les toi-même sous ton reel (« Mettre à jour mes vues Instagram »).
        </p>
      </section>

      <section className="mt-6 rounded-[20px] border border-ink/10 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-body text-[15px] font-semibold text-ink">Ta série</h2>
          <p className="font-display text-[22px] font-semibold text-ink">
            {creator.streak.current} jour{creator.streak.current > 1 ? "s" : ""} d&apos;affilée
          </p>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink/10">
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${Math.round((creator.streak.thisMonth / creator.streak.daysInThisMonth) * 100)}%` }}
          />
        </div>
        <p className="mt-2 font-body text-[13px] text-ink-muted">
          {creator.streak.thisMonth} / {creator.streak.daysInThisMonth} jours avec une vidéo ce mois-ci.{" "}
          {creator.streak.stillPossible
            ? `Publie chaque jour jusqu'à la fin du mois pour gagner ${formatEuros(STREAK_BONUS_CENTS)}.`
            : `Plus de ${STREAK_JOKERS_PER_MONTH} jours manqués ce mois-ci : le bonus de ${formatEuros(STREAK_BONUS_CENTS)} repart le mois prochain.`}
        </p>
        <p className="mt-2 rounded-[12px] bg-ink/[0.04] px-3 py-2 font-body text-[13px] leading-relaxed text-ink-muted">
          🃏 <strong className="text-ink">
            {creator.streak.jokersLeft} joker{creator.streak.jokersLeft > 1 ? "s" : ""} restant{creator.streak.jokersLeft > 1 ? "s" : ""} ce mois-ci
          </strong>{" "}
          : malade ou pas le temps, un jour sans vidéo utilise un joker et ta série continue ({STREAK_JOKERS_PER_MONTH} par mois). Astuce :
          prépare 2 ou 3 brouillons d&apos;avance pour les jours difficiles.
        </p>
        {creator.streak.completedMonths.length > 0 && (
          <p className="mt-1 font-body text-[13px] text-success">
            Mois complets : {creator.streak.completedMonths.length} · {formatEuros(creator.streak.bonusCents)} de bonus gagnés.
          </p>
        )}
      </section>


      <section className="mt-8 rounded-[20px] border border-ink/10 bg-ink/[0.03] p-5">
        <h2 className="font-body text-[15px] font-semibold text-ink">Ce que tu peux filmer</h2>
        <p className="mt-1 font-body text-[13.5px] leading-relaxed text-ink-muted">
          La simulation montre la création d&apos;un SaaS de A à Z : l&apos;objectif de revenus, les choix, le potentiel, puis le site
          généré. Ouvre-la sur ton ordinateur et filme l&apos;écran avec ton téléphone. Rien n&apos;est enregistré, tu peux la rejouer
          autant que tu veux.
        </p>
        <a
          href="/simulation"
          target="_blank"
          rel="noopener"
          className="mt-4 inline-flex h-11 items-center justify-center rounded-full bg-ink px-5 font-body text-[14px] font-semibold text-canvas transition-transform hover:scale-[1.02]"
        >
          Ouvrir la simulation
        </a>
        <p className="mt-5 font-body text-[13.5px] leading-relaxed text-ink-muted">
          Nouveau format : la roue des business. Elle défile comme une machine à sous et tombe toujours sur « SaaS ». Ouvre-la en
          plein écran, appuie sur espace ou touche l&apos;écran, et filme.
        </p>
        <a
          href="/roue"
          target="_blank"
          rel="noopener"
          className="mt-3 inline-flex h-11 items-center justify-center rounded-full border border-ink/15 px-5 font-body text-[14px] font-semibold text-ink transition-transform hover:scale-[1.02]"
        >
          Ouvrir la roue des business
        </a>
        <a
          href="/roue-noel"
          target="_blank"
          rel="noopener"
          className="ml-2 mt-3 inline-flex h-11 items-center justify-center rounded-full border border-ink/15 px-5 font-body text-[14px] font-semibold text-ink transition-transform hover:scale-[1.02]"
        >
          Ouvrir la roue de Noël
        </a>
        <p className="mt-2 font-body text-[12.5px] text-ink-faint">
          Roue de Noël : des cadeaux de riches (Rolex, GT3 RS, Tesla…), elle tombe sur un cadeau au hasard à chaque tour.
        </p>
        <p className="mt-3 font-body text-[12.5px] text-ink-faint">
          Pense à indiquer « Collaboration commerciale » sur chaque vidéo.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="font-body text-[15px] font-semibold text-ink">Tes vidéos ({creator.posts.length})</h2>
        {creator.posts.length === 0 ? (
          <p className="mt-3 font-body text-[14px] text-ink-muted">Aucune vidéo pour l&apos;instant.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {creator.posts.map((post) => (
              <li key={post.key} className="rounded-[14px] border border-ink/10 p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-body text-[12.5px] text-ink-faint">
                    Publiée le {new Date(post.postedAt).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}
                    {post.carousel && (
                      <span className="ml-2 rounded-full bg-ink/10 px-2 py-0.5 text-ink-muted">🖼️ carrousel · {formatEuros(post.rate)} / 1 000 vues</span>
                    )}
                    {post.rate > RATE_CENTS_PER_1000_VIEWS && (
                      <span className="ml-2 rounded-full bg-accent/15 px-2 py-0.5 text-accent">🚀 boostée · {formatEuros(post.rate)} / 1 000 vues</span>
                    )}
                  </p>
                  <p className="shrink-0 text-right font-body text-[13px] text-ink">
                    <span className="font-display text-[16px] font-semibold">{formatEuros(post.earnedCents)}</span>
                    {bonusCents(post.views) > 0 && <span className="text-ink-faint"> dont {formatEuros(bonusCents(post.views))} de bonus</span>}
                  </p>
                </div>
                <div className="mt-2 flex flex-col gap-1.5">
                  {[post.tiktok, post.instagram].map((v, i) => {
                    const platform = i === 0 ? "tiktok" : "instagram";
                    const name = i === 0 ? "TikTok" : "Instagram";
                    if (!v) return <AddMissingLink key={platform} token={creator.token} post={post.key} platform={platform} />;
                    const counted = post.counted === platform;
                    return (
                      <div key={platform}>
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <a href={v.url} target="_blank" rel="noreferrer" className="font-body text-[13.5px] font-semibold text-ink hover:text-accent">
                            {name}
                          </a>
                          <span className="ml-2 font-body text-[12px] text-ink-faint">
                            {v.status === "rejected"
                              ? `non comptée${v.rejected_reason ? ` : ${v.rejected_reason}` : ""}`
                              : platform === "instagram"
                                ? v.views_checked_at
                                  ? `mis à jour ${ago(v.views_checked_at)}`
                                  : "indique tes vues ci-dessous"
                                : v.last_error
                                  ? "lecture en cours, on réessaie"
                                  : `mis à jour ${ago(v.views_checked_at)}`}
                          </span>
                        </div>
                        <p className={`shrink-0 font-body text-[13.5px] tabular-nums ${counted ? "font-semibold text-accent" : "text-ink-faint"}`}>
                          {formatViews(Number(v.views))} vues{counted && post.tiktok && post.instagram ? " · comptées" : ""}
                        </p>
                      </div>
                      {platform === "instagram" && v.status !== "rejected" && (
                        <InstagramViewsForm token={creator.token} videoId={v.id} current={Number(v.views)} />
                      )}
                      </div>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <details className="mt-8 rounded-[16px] border border-ink/10 p-4">
        <summary className="cursor-pointer font-body text-[14px] text-ink-muted">
          Ton compte TikTok : @{creator.tiktok_handle} · changer le nom
        </summary>
        <div className="mt-4">
          <InstagramForm token={creator.token} initial={creator.tiktok_handle} endpoint="/api/creators/tiktok" />
          <p className="mt-2 font-body text-[12px] text-ink-faint">
            Tu as renommé ton compte ou tu postes depuis un autre ? Mets ton nouveau @ : tes vidéos et tes gains restent les mêmes.
          </p>
        </div>
      </details>

      <details className="mt-8 rounded-[16px] border border-ink/10 p-4">
        <summary className="cursor-pointer font-body text-[14px] text-ink-muted">
          Ton compte Instagram{creator.instagram_handle ? ` : @${creator.instagram_handle}` : " (facultatif)"}
        </summary>
        <div className="mt-4">
          <InstagramForm token={creator.token} initial={creator.instagram_handle} />
        </div>
      </details>

      {creator.email && (
        <details className="mt-8 rounded-[16px] border border-ink/10 p-4">
          <summary className="cursor-pointer font-body text-[14px] text-ink-muted">
            Tes rappels par email : {creator.reminders_off_at ? "arrêtés" : "activés"} ({creator.email}) · modifier
          </summary>
          <div className="mt-4">
            <EmailForm token={creator.token} initial={creator.email} />
            <p className="mt-2 font-body text-[12px] text-ink-faint">Enregistrer ton email réactive les rappels.</p>
          </div>
        </details>
      )}

      {hasPaypal(creator) && (
        <details className="mt-8 rounded-[16px] border border-ink/10 p-4">
          <summary className="cursor-pointer font-body text-[14px] text-ink-muted">
            💸 Paiement par PayPal ({creator.payout_details.replace(/^(.{2}).*(@.*)$/, "$1…$2")}) · changer mon e-mail PayPal
          </summary>
          <div className="mt-4">
            <PayoutForm token={creator.token} initialDetails="" />
          </div>
        </details>
      )}

      {creator.payouts.length > 0 && (
        <section className="mt-8">
          <h2 className="font-body text-[15px] font-semibold text-ink">Paiements reçus</h2>
          <ul className="mt-3 flex flex-col gap-1 font-body text-[14px] text-ink-muted">
            {creator.payouts.map((p) => (
              <li key={p.id} className="flex justify-between">
                <span>{new Date(p.created_at).toLocaleDateString("fr-FR")}</span>
                <span className="text-ink">{formatEuros(p.amount_cents)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
