import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { PricingCards } from "@/components/pricing/pricing-cards";
import { TrustBlock } from "@/components/pricing/trust-block";
import { AccessCodeInline } from "@/components/access/access-code-inline";
import { ContactBubble } from "@/components/contact/contact-bubble";

export const metadata: Metadata = {
  alternates: { canonical: "/tarifs" },
  title: "Tarifs — SaaSFounder",
};

// Static: the pricing cards check the session in the browser on click.
export default function TarifsPage() {
  return (
    <div className="min-h-screen">
      <header className="px-5 py-6 sm:px-8">
        <Link href="/" className="inline-flex">
          <Logo />
        </Link>
      </header>
      <div className="mx-auto max-w-4xl px-5 pb-28 sm:px-8">
        <PricingCards />
        <TrustBlock className="mx-auto mt-8 w-full max-w-[560px]" />
        <div className="mx-auto max-w-[560px]">
          <AccessCodeInline />
        </div>
      </div>
      <ContactBubble context="onboarding" />
    </div>
  );
}
