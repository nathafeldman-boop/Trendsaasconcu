import type { Metadata } from "next";
import { WizardLoader } from "@/components/onboarding/wizard-loader";
import { ContactBubble } from "@/components/contact/contact-bubble";

export const metadata: Metadata = {
  alternates: { canonical: "/commencer" },
  title: "Trouve ton idée — SaaSFounder",
  description: "Réponds à quelques questions pour recevoir ton idée, ton prompt et ton plan des 30 jours.",
};

export default function CommencerPage() {
  return (
    <>
      <WizardLoader />
      <ContactBubble context="onboarding" />
    </>
  );
}
