"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CountUp } from "@/components/ui/count-up";
import { StepShell } from "@/components/onboarding/step-shell";
import type { ShellProps } from "@/components/onboarding/funnel-screens";
import { TRUSTED_COUNT } from "@/components/onboarding/funnel";
import { REVIEWS, type Review } from "@/components/onboarding/testimonials";
import { createClient } from "@/lib/supabase/client";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function Avatar({ review, className }: { review: Review; className?: string }) {
  if (review.photo) {
    return <Image src={review.photo} alt={review.name} width={44} height={44} className={`rounded-full object-cover ring-2 ring-canvas ${className ?? ""}`} />;
  }
  const [from, to] = review.colors ?? ["#a1a1aa", "#52525b"];
  return (
    <span
      className={`flex items-center justify-center rounded-full font-display text-[15px] font-semibold text-white ring-2 ring-canvas ${className ?? ""}`}
      style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
    >
      {review.name[0]}
    </span>
  );
}

/** Right after the dream: how many people trusted SaaSFounder, their faces, one review. */
export function TrustScreen({ shell, onNext }: { shell: ShellProps; onNext: () => void }) {
  const faces = REVIEWS.slice(0, 5);
  const featured = REVIEWS.find((r) => r.photo) ?? REVIEWS[0];
  return (
    <StepShell
      {...shell}
      center
      eyebrow="Tu n'es pas seul"
      title={
        <span className="block font-display text-[56px] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums">
          +<CountUp value={TRUSTED_COUNT} format={(n) => Math.round(n).toLocaleString("fr-FR")} />
        </span>
      }
      footer={
        <Button onClick={onNext} className="w-full">
          Continuer
        </Button>
      }
    >
      <p className="font-display text-[20px] font-medium leading-snug text-ink">personnes nous ont fait confiance pour créer leur business.</p>
      <p className="mt-3 font-body text-[14px] leading-relaxed text-ink-muted">Et beaucoup n&apos;ont pas seulement créé leur business : ils en ont aussi tiré leurs premiers revenus.</p>

      <div className="mt-7 flex justify-center -space-x-3">
        {faces.map((r, i) => (
          <motion.div key={r.name} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.08, duration: 0.4, ease: EASE }}>
            <Avatar review={r} className="size-11" />
          </motion.div>
        ))}
      </div>

      <motion.figure
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8, duration: 0.5, ease: EASE }}
        className="glass-panel mt-8 rounded-[22px] p-5 text-left"
      >
        <div className="flex gap-0.5 text-amber-300">
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} className="size-4 fill-current" />
          ))}
        </div>
        <blockquote className="mt-3 font-display text-[19px] font-medium leading-snug text-ink">« {featured.quote} »</blockquote>
        <figcaption className="mt-4 flex items-center gap-3">
          <Avatar review={featured} className="size-9" />
          <span className="font-body text-[14px] font-semibold text-ink">{featured.name}</span>
        </figcaption>
      </motion.figure>
    </StepShell>
  );
}

/** Their first name from the account just created (email signup or Google). */
export function useFirstName() {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    void supabase.auth.getUser().then(({ data }) => {
      const meta = (data.user?.user_metadata ?? {}) as Record<string, unknown>;
      const raw = String(meta.first_name || meta.given_name || meta.full_name || meta.name || "").trim();
      if (raw) setName(raw.split(/\s+/)[0]);
    });
  }, []);
  return name;
}

const ROADMAP = [
  { title: "On trouve ton idée et on écrit ton site, prêt à lancer.", detail: "L'idée qui colle à ton temps et à ton objectif, et le prompt qui fait construire tout ton site par l'IA." },
  { title: "On prépare tes vidéos marketing.", detail: "Les idées et les scripts de tes vidéos TikTok et Reels, pour faire venir tes premiers clients." },
  { title: "Le reste est automatisé avec SaaSFounder.", detail: "Paiements, mise en ligne, suivi de tes revenus : tout est guidé, étape par étape." },
];

/** "{Prénom}, voilà comment on t'amène à tes premiers revenus." */
export function RoadmapScreen({ shell, onNext }: { shell: ShellProps; onNext: () => void }) {
  const name = useFirstName();
  return (
    <StepShell
      {...shell}
      eyebrow="Ton plan"
      title={<>{name ? `${name}, voilà` : "Voilà"} comment on t&apos;amène à tes premiers revenus.</>}
      footer={
        <Button onClick={onNext} className="w-full">
          Continuer
        </Button>
      }
    >
      <ol className="flex flex-col gap-3">
        {ROADMAP.map((item, i) => (
          <motion.li
            key={item.title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + i * 0.15, duration: 0.45, ease: EASE }}
            className="glass-panel flex gap-4 rounded-[18px] p-4"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-display text-[16px] font-semibold text-canvas">{i + 1}</span>
            <span>
              <span className="block font-display text-[17px] font-semibold leading-snug text-ink">{item.title}</span>
              <span className="mt-1 block font-body text-[14px] leading-relaxed text-ink-muted">{item.detail}</span>
            </span>
          </motion.li>
        ))}
      </ol>
    </StepShell>
  );
}

/** Right after signup: a customer's Stripe dashboard, the day before launch and a month later. */
export function BeforeAfterScreen({ shell, onNext }: { shell: ShellProps; onNext: () => void }) {
  return (
    <StepShell
      {...shell}
      eyebrow="Ils sont passés par là"
      title="Ils sont passés par là."
      footer={
        <Button onClick={onNext} className="w-full">
          Continuer
        </Button>
      }
    >
      <p className="font-display text-[22px] font-semibold text-ink">Avant</p>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} className="mt-3 overflow-hidden rounded-[16px] border border-ink/10">
        <Image src="/temoignages/stripe-avant.png" alt="Tableau de bord Stripe d'un client avant son lancement : 0 €, 0 paiement, 0 client" width={2103} height={748} className="h-auto w-full" />
      </motion.div>

      <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5, duration: 0.4, ease: EASE }} className="my-5 flex justify-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-success/15 text-[26px] text-success">↓</span>
      </motion.div>

      <p className="font-display text-[22px] font-semibold text-ink">Un mois plus tard</p>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.45, ease: EASE }} className="mt-3 overflow-hidden rounded-[16px] border border-success/40">
        <Image src="/temoignages/stripe-apres.jpg" alt="Le même tableau de bord un mois plus tard : 1 077,34 €, 44 paiements, 48 clients dans la journée" width={1080} height={333} className="h-auto w-full" />
      </motion.div>
      <p className="mt-5 font-body text-[14px] leading-relaxed text-ink-muted">
        Le tableau de bord de paiement d&apos;un client, un mois après son lancement. C&apos;est le résultat que tu peux viser.
      </p>
    </StepShell>
  );
}
