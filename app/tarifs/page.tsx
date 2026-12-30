import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { ONBOARDING_THEME } from "@/components/onboarding/theme";
import { PricingCards } from "@/components/pricing/pricing-cards";
import { AccessCodeInline } from "@/components/access/access-code-inline";
import { ContactBubble } from "@/components/contact/contact-bubble";

export const metadata: Metadata = {
  alternates: { canonical: "/tarifs" },
  title: "Tarifs SaaSFounder : créer son SaaS avec l'IA dès 10 €",
  description:
    "Les formules SaaSFounder : 1 semaine, 1 mois, 3 mois ou à vie. Ton idée de SaaS et ton site écrit pour toi. Résiliable en un clic, garantie 48 h.",
};

// Static: the pricing cards check the session in the browser.
export default function TarifsPage() {
  return (
    <>
      <div className={`${ONBOARDING_THEME} min-h-screen`}>
        <header className="mx-auto max-w-[1200px] px-5 py-6 sm:px-8 lg:px-12">
          <Link href="/" className="inline-flex">
            <Logo />
          </Link>
        </header>
        <div className="mx-auto max-w-[1200px] px-[17px] pb-28 sm:px-8 lg:px-12">
          <PricingCards title="Choisis ton plan SaaSFounder." />
          <div className="mx-auto max-w-[560px]">
            <AccessCodeInline />
          </div>
        </div>
      </div>
      <ContactBubble context="onboarding" />
    </>
  );
}
