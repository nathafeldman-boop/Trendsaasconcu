import { Nav } from "@/components/landing/nav";
import { Hero } from "@/components/landing/hero";
import { ToolsMarquee } from "@/components/landing/tools-marquee";
import { HowItWorks } from "@/components/landing/how-it-works";
import { FAQ, FaqSection } from "@/components/landing/faq-section";
import { FinalCta } from "@/components/landing/final-cta";
import { LatestPosts } from "@/components/landing/latest-posts";
import { LatestGuides } from "@/components/landing/latest-guides";
import { Footer } from "@/components/landing/footer";
import { JsonLd } from "@/components/seo/json-ld";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  // Shown to people who search the name: they recognise the right site.
  description:
    "Site officiel de SaaSFounder (saasfounder.eu). Trouve ton idée de SaaS, reçois le prompt qui construit ton site avec l'IA et ton plan pour vendre.",
};

// Re-rendered hourly so the latest guides appear on the day they go live.
export const revalidate = 3600;

const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    description:
      "Plateforme française qui aide les débutants, même sans savoir coder, à créer leur propre SaaS avec l'IA puis à trouver leurs premiers clients.",
    alternateName: ["SaaS Founder", "saasfounder", "saasfounder.eu"],
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/logo-512.png`, width: 512, height: 512 },
    email: "saasfounderpro@gmail.com",
    foundingDate: "2026",
    areaServed: "FR",
    knowsAbout: ["SaaS", "créer un SaaS sans coder", "intelligence artificielle", "Claude Code", "Lovable", "gagner de l'argent en ligne"],
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    // Google's "site name" in results: the brand, not the domain.
    name: SITE_NAME,
    alternateName: ["SaaS Founder", "saasfounder", "saasfounder.eu"],
    url: SITE_URL,
    publisher: { "@id": `${SITE_URL}/#organization` },
    inLanguage: "fr-FR",
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  },
];

// Fully static: served from the CDN closest to the visitor. One way in, the
// questionnaire; the plans show at its end.
export default function Home() {
  return (
    <>
      <JsonLd data={STRUCTURED_DATA} />
      <Nav />
      <main className="relative">
        <Hero />
        <ToolsMarquee />
        <HowItWorks />
        <FaqSection />
        <LatestPosts />
        <LatestGuides />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
