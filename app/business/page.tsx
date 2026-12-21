import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/landing/nav";
import { Footer } from "@/components/landing/footer";
import { JsonLd } from "@/components/seo/json-ld";
import { listSeoPages } from "@/lib/seo/store";
import { FAMILIES, isPruned } from "@/lib/seo/topics";
import { SITE_URL } from "@/lib/site";

// Pillar page for the head term "business": a direct definition (what
// answer engines quote), the ways to start one, and links to every guide
// about business on the site, so the whole cluster points here. Static
// text, links refreshed hourly.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Business : c'est quoi, quel business lancer et comment le créer en 2027",
  description:
    "Un business, c'est une activité qui vend un produit ou un service avec profit. Les types de business, comment trouver le tien, le lancer sans argent et avec l'IA : le guide complet.",
  alternates: { canonical: "/business" },
};

const DEFINITION =
  "Un business est une activité qui vend un produit ou un service à des clients pour gagner plus d'argent qu'elle n'en dépense. Il peut être physique (une boutique, un restaurant) ou en ligne (un site, une application, une formation), et se lancer seul, souvent avec très peu d'argent au départ.";

const TYPES = [
  { name: "Le business en ligne", text: "Un site, une application ou un logiciel (SaaS) vendu par abonnement. Peu de frais, des clients partout, et ça peut tourner pendant que tu dors." },
  { name: "Le service", text: "Tu vends ton temps ou ton savoir-faire : montage vidéo, cours particuliers, community management. Rapide à lancer, mais limité par tes heures." },
  { name: "L'achat-revente", text: "Acheter moins cher, revendre plus cher : Vinted, sneakers, objets de seconde main. Simple, mais il faut du stock et du temps." },
  { name: "Le produit numérique", text: "Un ebook, des templates, une formation : créé une fois, vendu à l'infini." },
  { name: "Le business physique", text: "Boutique, food truck, salon : plus d'investissement de départ, mais des clients locaux." },
];

const STEPS = [
  { t: "Trouve un problème qui coûte déjà du temps ou de l'argent à quelqu'un", d: "Un bon business répond à un vrai besoin, pas à une idée « cool ». Écoute les gens râler : chaque plainte est une idée." },
  { t: "Choisis une cible précise", d: "« Les coiffeurs indépendants » plutôt que « les entreprises ». Plus c'est précis, plus c'est facile de vendre." },
  { t: "Lance une première version en quelques jours", d: "Pas besoin d'un produit parfait. Avec l'IA, un site ou une application se construit sans savoir coder." },
  { t: "Trouve tes 10 premiers clients à la main", d: "Messages, vidéos TikTok, groupes Facebook : parle directement à ta cible." },
  { t: "Encaisse, écoute, améliore", d: "Le premier euro gagné vaut plus que tous les plans. Ensuite, tu ajustes avec ce que disent tes clients." },
];

const FAQ = [
  { q: "C'est quoi un business ?", a: DEFINITION },
  { q: "Quel business lancer quand on débute ?", a: "Un business en ligne à faible coût : un service que tu sais déjà faire, ou un petit logiciel en ligne (SaaS) vendu par abonnement. Les deux se lancent sans local ni stock, et en quelques jours avec l'IA." },
  { q: "Peut-on lancer un business sans argent ?", a: "Oui. Un service ou un business en ligne peut démarrer avec 0 à 50 € : un nom de domaine, des outils gratuits et ton temps. Ce qui manque le plus souvent, ce n'est pas l'argent, c'est une idée précise et une méthode." },
  { q: "Quel business rapporte le plus ?", a: "Ceux à revenus récurrents, comme les abonnements : chaque client paie tous les mois, sans que tu doives le retrouver. C'est pour ça que les logiciels en ligne (SaaS) sont parmi les business les plus rentables pour un débutant." },
  { q: "Comment trouver une idée de business ?", a: "Pars de ce que tu connais (tes études, ton job, ta passion) et cherche ce qui fait perdre du temps ou de l'argent aux gens autour. SaaSFounder te propose une idée adaptée à ton profil en 2 minutes, gratuitement." },
];

export default async function BusinessPage() {
  const pages = (await listSeoPages())
    .filter((p) => !isPruned(p.family) && /business/i.test(p.title))
    .slice(0, 80);

  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: "Business : c'est quoi, quel business lancer et comment le créer",
      url: `${SITE_URL}/business`,
      inLanguage: "fr-FR",
      publisher: { "@id": `${SITE_URL}/#organization` },
      about: { "@type": "Thing", name: "Business" },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  const h2 = "font-display text-[26px] font-semibold tracking-[-0.03em] text-ink";
  const p = "font-body text-[16px] leading-relaxed text-ink-muted";

  return (
    <>
      <JsonLd data={structured} />
      <Nav />
      <main className="mx-auto max-w-[820px] px-5 pb-20 pt-10 sm:px-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">Le guide</p>
        <h1 className="mt-4 font-display text-[34px] font-semibold leading-[1.08] tracking-[-0.04em] text-ink sm:text-[46px]">
          Business : c&apos;est quoi, lequel lancer et comment le créer
        </h1>

        <aside className="mt-6 rounded-[16px] border border-accent/30 bg-accent/[0.06] p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">En bref</p>
          <p className="mt-2 font-body text-[16.5px] leading-relaxed text-ink">{DEFINITION}</p>
        </aside>

        <section className="mt-12">
          <h2 className={h2}>Les 5 grands types de business</h2>
          <ul className="mt-5 flex flex-col gap-3">
            {TYPES.map((t) => (
              <li key={t.name} className="rounded-[14px] border border-ink/10 p-5">
                <p className="font-body text-[16px] font-semibold text-ink">{t.name}</p>
                <p className={`mt-1.5 ${p}`}>{t.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12">
          <h2 className={h2}>Créer son business en 5 étapes</h2>
          <ol className="mt-5 flex flex-col gap-3">
            {STEPS.map((s, i) => (
              <li key={s.t} className="rounded-[14px] border border-ink/10 p-5">
                <p className="font-body text-[16px] font-semibold text-ink">
                  {i + 1}. {s.t}
                </p>
                <p className={`mt-1.5 ${p}`}>{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-12 rounded-[20px] border border-accent/30 bg-raised p-6 text-center">
          <h2 className="font-display text-[22px] font-semibold text-ink">Trouve ton idée de business en 2 minutes</h2>
          <p className={`mx-auto mt-2 max-w-md ${p}`}>Réponds à quelques questions : on te donne l&apos;idée faite pour toi et le plan pour encaisser tes premiers euros.</p>
          <Link href="/commencer" className="mt-5 inline-flex h-[52px] items-center rounded-pill bg-accent px-7 font-body text-[15px] font-semibold text-white">
            Trouver mon idée gratuitement
          </Link>
        </section>

        {pages.length > 0 && (
          <section className="mt-12">
            <h2 className={h2}>Tous nos guides business</h2>
            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              {pages.map((pg) => (
                <li key={`${pg.family}/${pg.slug}`}>
                  <Link href={`${FAMILIES[pg.family].path}/${pg.slug}`} className="block rounded-[12px] border border-ink/10 px-4 py-3 font-body text-[14.5px] text-ink hover:border-accent/50">
                    {pg.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-12">
          <h2 className={h2}>Questions fréquentes</h2>
          <div className="mt-5 flex flex-col gap-4">
            {FAQ.map((f) => (
              <div key={f.q}>
                <h3 className="font-body text-[16px] font-semibold text-ink">{f.q}</h3>
                <p className={`mt-1.5 ${p}`}>{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
