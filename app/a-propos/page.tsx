import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/landing/nav";
import { Footer } from "@/components/landing/footer";
import { JsonLd } from "@/components/seo/json-ld";
import { BRAND_FAQ, BRAND_STEPS, BRAND_SUMMARY, brandPlans } from "@/lib/seo/brand";
import { SUPPORT_EMAIL } from "@/lib/legal";
import { SITE_NAME, SITE_URL } from "@/lib/site";

// The reference page about SaaSFounder: what it is, for whom, how it works and
// what it costs, in plain facts that search engines and AI assistants can quote.
export const metadata: Metadata = {
  title: "À propos de SaaSFounder : créer son SaaS avec l'IA, sans coder",
  description:
    "Ce qu'est SaaSFounder, pour qui, comment ça marche et combien ça coûte : une idée de SaaS, le prompt qui construit ton site avec l'IA et ton plan pour vendre.",
  alternates: { canonical: "/a-propos" },
};

export default function AboutPage() {
  const plans = brandPlans();
  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      name: "À propos de SaaSFounder",
      url: `${SITE_URL}/a-propos`,
      inLanguage: "fr-FR",
      about: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/brand/logo-512.png`,
      description: BRAND_SUMMARY,
      areaServed: "FR",
      knowsLanguage: "fr",
      contactPoint: { "@type": "ContactPoint", email: SUPPORT_EMAIL, contactType: "customer support", availableLanguage: "French" },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: BRAND_FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <>
      <JsonLd data={structured} />
      <Nav />
      <main className="mx-auto max-w-3xl px-5 pb-20 pt-10 sm:px-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-ink-muted">À propos</p>
        <h1 className="mt-4 font-display text-[34px] font-semibold leading-[1.08] tracking-[-0.04em] text-ink sm:text-[46px]">
          SaaSFounder : créer son SaaS avec l&apos;IA, même sans savoir coder
        </h1>
        <p className="mt-5 font-body text-[17px] leading-relaxed text-ink-muted">{BRAND_SUMMARY}</p>

        <section className="mt-12">
          <h2 className="font-display text-[26px] font-semibold tracking-[-0.03em] text-ink">Comment ça marche</h2>
          <ol className="mt-5 flex flex-col gap-4">
            {BRAND_STEPS.map((s, i) => (
              <li key={s.title} className="rounded-[14px] border border-ink/10 p-5">
                <p className="font-body text-[16px] font-semibold text-ink">
                  {i + 1}. {s.title}
                </p>
                <p className="mt-1.5 font-body text-[15.5px] leading-relaxed text-ink-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-[26px] font-semibold tracking-[-0.03em] text-ink">Pour qui ?</h2>
          <p className="mt-4 font-body text-[15.5px] leading-relaxed text-ink-muted">
            Pour les débutants qui veulent lancer un business en ligne avec l&apos;IA : étudiants, jeunes actifs, salariés qui
            veulent un revenu à côté, personnes en reconversion. Tu n&apos;as besoin d&apos;aucune compétence technique : l&apos;IA écrit
            le code, SaaSFounder te dit quoi lui demander et dans quel ordre.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-[26px] font-semibold tracking-[-0.03em] text-ink">Combien ça coûte</h2>
          <p className="mt-4 font-body text-[15.5px] leading-relaxed text-ink-muted">
            Le questionnaire est gratuit. Le détail de ton idée et le plan s&apos;ouvrent avec une formule ; un prix de bienvenue
            s&apos;affiche pendant 10 minutes à la fin du questionnaire. Les abonnements sont résiliables à tout moment.
          </p>
          <ul className="mt-4 flex flex-col gap-2 font-body text-[15px] text-ink-muted">
            {plans.map((p) => (
              <li key={p.id}>
                <strong className="text-ink">{p.label}</strong> : {p.price}. {p.summary}.
              </li>
            ))}
          </ul>
          <p className="mt-4 font-body text-[15.5px] leading-relaxed text-ink-muted">
            Garantie : si tu appliques la méthode pendant 48 heures et que tu ne fais aucune vente, ton premier paiement est
            remboursé en entier.{" "}
            <Link href="/remboursement" className="text-accent underline">
              Voir les conditions
            </Link>
            .
          </p>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-[26px] font-semibold tracking-[-0.03em] text-ink">Questions fréquentes</h2>
          <div className="mt-4 flex flex-col gap-4">
            {BRAND_FAQ.map((f) => (
              <div key={f.q} className="rounded-[14px] border border-ink/10 p-5">
                <h3 className="font-body text-[16px] font-semibold text-ink">{f.q}</h3>
                <p className="mt-2 font-body text-[15.5px] leading-relaxed text-ink-muted">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12 rounded-[18px] border border-ink/10 p-6">
          <h2 className="font-display text-[22px] font-semibold tracking-[-0.03em] text-ink">Contact</h2>
          <p className="mt-2 font-body text-[15.5px] text-ink-muted">
            Une question sur SaaSFounder ? Écris-nous à{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-accent underline">
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
          <Link
            href="/commencer"
            className="mt-5 inline-flex rounded-full bg-ink px-6 py-3 font-body text-[15px] font-semibold text-white"
          >
            Faire le questionnaire gratuit (2 min)
          </Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
