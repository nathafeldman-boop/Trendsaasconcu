"use client";

import { motion } from "framer-motion";
import { Bot, Check, Clapperboard, CreditCard, Lightbulb, LineChart, Rocket, Wand2 } from "lucide-react";
import { StepShell } from "@/components/onboarding/step-shell";
import { Button } from "@/components/ui/button";
import { Testimonials } from "@/components/onboarding/testimonials";
import type { ShellProps } from "@/components/onboarding/funnel-screens";
import type { Answers } from "@/components/onboarding/funnel";

// Right after the generation: everything waiting in their space, each with
// what it would take without SaaSFounder. Market prices are orders of
// magnitude ("souvent"), not quotes.

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function ValueScreen({ shell, answers, onNext }: { shell: ShellProps; answers: Answers; onNext: () => void }) {
  const goal = Number(answers.revenueGoal) || null;
  const items = [
    { icon: Lightbulb, title: "Ton idée de SaaS validée", detail: "un problème que des gens paient déjà pour régler", instead: "des semaines à chercher seul" },
    { icon: Wand2, title: "Le prompt qui construit ton site", detail: "pages, comptes clients, paiements, mise en ligne", instead: "un développeur freelance : souvent plus de 2 000 €" },
    { icon: Rocket, title: "Le Pilote auto", detail: "dépôt, base de données et domaine créés pour toi", instead: "des heures de configuration technique" },
    { icon: CreditCard, title: "Tes paiements branchés", detail: "abonnements qui tombent chaque mois sur ton compte", instead: "un intégrateur Stripe" },
    { icon: Clapperboard, title: "30 jours de contenu", detail: "scripts TikTok et Reels prêts à tourner", instead: "un community manager : souvent 500 € par mois" },
    { icon: Bot, title: "Ton coach IA, 24 h/24", detail: "il connaît ton projet et te débloque en direct", instead: "un coach business : souvent 100 € de l'heure" },
    { icon: LineChart, title: "Ton tableau de revenus", detail: "MRR, abonnés et conseils sur ton prix", instead: "un tableur à tenir à la main" },
  ];

  return (
    <StepShell
      {...shell}
      eyebrow="Tout est prêt"
      title={
        <>
          Voilà tout ce qui <span className="font-serif italic tracking-normal text-accent">t&apos;attend.</span>
        </>
      }
      subtitle={goal ? `Tout ce qu'il faut pour viser ${goal.toLocaleString("fr-FR")} € par mois, au même endroit.` : "Tout ce qu'il faut pour lancer ton SaaS, au même endroit."}
      footer={
        <Button onClick={onNext} className="w-full">
          Continuer
        </Button>
      }
    >
      <ul className="flex flex-col gap-2">
        {items.map((item, i) => (
          <motion.li
            key={item.title}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.12, duration: 0.4, ease: EASE }}
            className="glass-panel flex items-start gap-3 rounded-[16px] px-4 py-3"
          >
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-accent/15 text-accent">
              <item.icon className="size-[18px]" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 font-body text-[15px] font-semibold text-ink">
                {item.title}
                <Check className="size-3.5 shrink-0 text-success" strokeWidth={3} />
              </span>
              <span className="block font-body text-[13px] leading-snug text-ink-muted">{item.detail}</span>
              <span className="mt-1 block font-body text-[12px] text-ink-faint">
                Sans nous : <span className="line-through decoration-ink-faint/60">{item.instead}</span>
              </span>
            </span>
          </motion.li>
        ))}
      </ul>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 + items.length * 0.12 + 0.2 }}
        className="mt-4 text-center font-body text-[14px] font-semibold text-ink"
      >
        Dans ton espace dès aujourd&apos;hui (le contenu dépend de ta formule).
      </motion.p>
      <Testimonials className="mt-6" />
    </StepShell>
  );
}
