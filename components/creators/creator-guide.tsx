import Link from "next/link";
import { BookOpen, ExternalLink } from "lucide-react";
import { BONUSES, CONTEST, formatEuros, formatViews } from "@/lib/creators/program";
import { COMPETITOR_BREAKDOWNS, HOOK_BANK, RESOURCE_SECTIONS, SCRIPTS } from "@/lib/creators/breakdowns";

// Marceau's creator SOP (Notion), rewritten here so creators read it in one
// click, without a Notion account. Amounts come from the program itself
// (lib/creators/program.ts), so the guide always matches what is paid.

const CONCEPTS = {
  latest: ["https://www.tiktok.com/@lucy.trs0/video/7720168775919668502"],
  solo: ["https://www.instagram.com/reel/DeumUWEokno/", "https://www.instagram.com/reel/DgW7p4aswVW/"],
  reaction: ["https://www.instagram.com/reel/DgFKclmIOyu/", "https://www.instagram.com/reel/DgWhInJM0xS/"],
  hooks: [
    "Depuis quand Elon Musk autorise ça",
    "Depuis quand Yomi Denzel autorise ça",
    "27 ans de prison et je découvre ça que maintenant",
    "7 ans au SMIC et je découvre ça",
    "18 ans d'existence et je vois ça que maintenant",
  ],
};

function Section({ n, title, children, open = false }: { n: string; title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group rounded-[16px] border border-ink/10 bg-ink/[0.02] px-4 py-3">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <span className="font-display text-[17px] font-semibold text-ink">
          <span className="mr-2 font-mono text-[13px] text-accent">{n}</span>
          {title}
        </span>
        <span className="text-ink-faint transition-transform group-open:rotate-180">▾</span>
      </summary>
      <div className="mt-3 flex flex-col gap-3 font-body text-[14.5px] leading-relaxed text-ink-muted [&_strong]:text-ink">{children}</div>
    </details>
  );
}

function List({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-1.5 pl-5">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}

function VideoLinks({ urls }: { urls: string[] }) {
  return (
    <span className="flex flex-wrap gap-2">
      {urls.map((u, i) => (
        <a key={u} href={u} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-ink/15 px-3 py-1 text-[13px] text-ink hover:border-accent/50">
          Exemple {i + 1} <ExternalLink className="size-3" />
        </a>
      ))}
    </span>
  );
}

export function CreatorGuide({ standalone = false }: { standalone?: boolean }) {
  return (
    <section id="guide" className={standalone ? "" : "mt-8 rounded-[20px] border-2 border-accent/40 p-5"}>
      {!standalone && (
        <>
          <h2 className="flex items-center gap-2 font-display text-[22px] font-semibold text-ink">
            <BookOpen className="size-5 text-accent" /> Le guide créateur
          </h2>
          <p className="mt-1 font-body text-[14px] text-ink-muted">Tout ce qu&apos;il faut savoir pour poster, être payé et parler de SaaSFounder. Clique sur une partie pour l&apos;ouvrir.</p>
        </>
      )}
      <div className="mt-4 flex flex-col gap-2">
        <Section n="01" title="Concepts viraux" open={standalone}>
          <p>Les formats qui marchent, à reproduire. Ouvre l&apos;exemple, puis refais le concept à ta façon sur Instagram ou TikTok.</p>
          <p>
            <strong>🔥 Le format du moment</strong>
          </p>
          <VideoLinks urls={CONCEPTS.latest} />
          <p>
            <strong>Vidéo solo</strong>
          </p>
          <VideoLinks urls={CONCEPTS.solo} />
          <p>
            <strong>Vidéo réaction</strong>
          </p>
          <VideoLinks urls={CONCEPTS.reaction} />
          <p>
            <strong>Les meilleurs textes (accroches)</strong>
          </p>
          <List items={CONCEPTS.hooks.map((h) => `« ${h} »`)} />
          <p>Et ainsi de suite avec les personnalités publiques et les personnes tendance du moment dans le business.</p>
        </Section>

        <Section n="02" title="Paiement & rémunération">
          <List
            items={[
              <>
                <strong>1 € pour 1 000 vues</strong> comptées.
              </>,
              <>
                Paiement <strong>chaque dimanche</strong>, sur PayPal.
              </>,
            ]}
          />
          <p>
            <strong>Bonus par vidéo</strong>
          </p>
          <List items={BONUSES.map((b) => `+${formatEuros(b.cents)} quand une vidéo atteint ${formatViews(b.views)} vues`)} />
          <p>
            <strong>Rythme</strong>
          </p>
          <List
            items={[
              "Minimum 1 vidéo par jour, aucune limite maximale.",
              "Publie sur Instagram et sur TikTok : la même vidéo sur les deux. On compte la plateforme qui a le plus de vues.",
            ]}
          />
          <p>
            <strong>Classement de décembre</strong>
          </p>
          <p>
            Jusqu&apos;au 26 décembre, les 3 premiers du classement gagnent un bonus sur l&apos;argent qu&apos;ils ont généré : 1er +{CONTEST.prizes[0]} %, 2e +{CONTEST.prizes[1]} %, 3e +{CONTEST.prizes[2]} %. Tout le monde est payé normalement en plus.
          </p>
        </Section>

        <Section n="03" title="Règles & fonctionnement">
          <List
            items={[
              <>
                <strong>Le groupe WhatsApp :</strong> tu y reçois les annonces et les défis, et tu y poses tes questions.
              </>,
              <>
                <strong>Ton e-mail PayPal</strong> dans ton espace : c&apos;est là que tes paiements arrivent. Vérifie qu&apos;il est exact.
              </>,
              <>
                <strong>Chaque vidéo publiée</strong> (TikTok comme Instagram) : copie son lien et ajoute-le dans ton espace. Sans lien, elle n&apos;est pas comptée.
              </>,
              <>
                <strong>Uniquement tes vidéos.</strong> Déclarer la vidéo de quelqu&apos;un d&apos;autre comme la tienne, c&apos;est le retrait immédiat du programme.
              </>,
              "Un problème avec ton espace ou un lien ? Dis-le dans le groupe WhatsApp.",
            ]}
          />
        </Section>

        <Section n="04" title="Découvrir SaaSFounder (pour en parler)">
          <p>
            <strong>C&apos;est quoi ?</strong> Une plateforme qui aide les débutants à créer leur propre SaaS (un logiciel en ligne, souvent vendu en abonnement) avec l&apos;IA, même sans savoir coder.
          </p>
          <p>
            <strong>Pour qui ?</strong> Les débutants, les étudiants, ceux qui veulent lancer un projet en ligne sans savoir par où commencer.
          </p>
          <p>
            <strong>Comment ça marche ?</strong>
          </p>
          <List
            items={[
              "Un questionnaire (gratuit) sur le niveau, le temps dispo et les objectifs.",
              "Une idée de SaaS adaptée aux réponses.",
              "Un prompt détaillé pour faire construire le site par une IA.",
              "Un guide pas à pas pour la mise en ligne (GitHub, Supabase, Stripe) et des ressources pour trouver les premiers clients.",
              "Selon la formule : plan marketing 30 jours, scripts de vidéos, coach IA, suivi des revenus.",
            ]}
          />
          <p>
            <strong>L&apos;adresse à écrire partout : saasfounder.eu, toujours avec le « .eu ».</strong> Mets-la en gros sur la dernière image du carrousel, dans la description et en commentaire épinglé. N&apos;écris jamais « SaaSFounder » tout seul ni « tape le nom sur Google » : les gens tombent sur une ancienne adresse qui ne marche plus.
          </p>
          <p>
            <strong>La phrase à faire comprendre :</strong> « Tu as une idée de logiciel mais tu ne sais pas coder ni par où commencer ? SaaSFounder t&apos;aide à trouver une idée de SaaS, à la construire avec l&apos;IA et à la lancer. »
          </p>
          <p>
            <strong>Ce qu&apos;on ne dit jamais :</strong> que c&apos;est automatique, que tout le monde réussit, que les ventes sont garanties, ou qu&apos;une fonctionnalité est dans toutes les formules si elle dépend de l&apos;offre.
          </p>
          <p>
            <Link href="/" target="_blank" className="text-accent underline underline-offset-2">
              Voir le site SaaSFounder
            </Link>
          </p>
        </Section>

        <Section n="05" title="Vidéos concurrentes décortiquées">
          <p>Les vidéos qui font des vues chez le concurrent, seconde par seconde. Ouvre-la, lis le découpage, puis refais-la pour SaaSFounder.</p>
          {COMPETITOR_BREAKDOWNS.map((v) => (
            <div key={v.url} className="rounded-[14px] border border-ink/10 bg-ink/[0.03] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="font-display text-[16px]">{v.title}</strong>
                <a href={v.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-ink/15 px-3 py-1 text-[12.5px] text-ink hover:border-accent/50">
                  Voir sur {v.platform} <ExternalLink className="size-3" />
                </a>
              </div>
              <p className="mt-1 font-mono text-[11px] text-ink-faint">{v.length}</p>
              <p className="mt-2">
                <strong>Pourquoi ça marche :</strong> {v.why}
              </p>
              <ol className="mt-2 flex flex-col gap-1.5">
                {v.timeline.map((t) => (
                  <li key={t.at} className="grid grid-cols-[72px_minmax(0,1fr)] gap-2">
                    <span className="font-mono text-[12px] text-accent">{t.at}</span>
                    <span>
                      {t.what}
                      {t.text && <span className="ml-1 rounded bg-white px-1.5 py-0.5 text-[12px] font-semibold text-black">« {t.text} »</span>}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-2">
                <strong>Rythme :</strong> {v.rhythm}
              </p>
              <p className="mt-2">
                <strong>À refaire pour SaaSFounder :</strong>
              </p>
              <List items={v.remake} />
            </div>
          ))}
        </Section>

        <Section n="06" title="Ressources gratuites pour faire des vues">
          <p>
            <strong>Banque d&apos;accroches</strong> (copie, adapte, teste)
          </p>
          <List items={HOOK_BANK} />
          <p>
            <strong>3 scripts prêts à tourner</strong>
          </p>
          {SCRIPTS.map((sc) => (
            <div key={sc.name}>
              <p className="text-ink">{sc.name}</p>
              <List items={sc.lines} />
            </div>
          ))}
          {RESOURCE_SECTIONS.map((r) => (
            <div key={r.title}>
              <p>
                <strong>{r.title}</strong>
              </p>
              <List items={r.items} />
            </div>
          ))}
        </Section>
      </div>
    </section>
  );
}
