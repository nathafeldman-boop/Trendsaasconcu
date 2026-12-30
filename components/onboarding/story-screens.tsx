"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Mail, ShieldCheck } from "lucide-react";
import { SignupForm } from "@/components/auth/signup-form";
import { GoButton } from "@/components/onboarding/go-button";
import { StepShell, type ShellProps } from "@/components/onboarding/step-shell";
import { REVIEWS, ReviewAvatar, ReviewCarousel } from "@/components/onboarding/testimonials";
import { LEVERS, LOADING_STEPS, TRUSTED_COUNT, diagnose, projection, type Answers } from "@/components/onboarding/funnel";
import { CountUp } from "@/components/ui/count-up";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const CARD = "border border-white/[0.13] bg-gradient-to-b from-[#15161b] to-[#0f1013]";

type StoryProps = { shell: ShellProps; onNext: () => void };

function euros(value: number) {
  // A full space between thousands: the narrow one disappears in bold titles.
  return `${Math.round(value).toLocaleString("fr-FR").replace(/\u202f/g, "\u00a0")}\u00a0€`;
}

/** Right after the dream: how many people trusted us, their faces, one review. */
export function TrustScreen({ shell, onNext }: StoryProps) {
  const featured = REVIEWS.find((r) => r.photo) ?? REVIEWS[0];
  return (
    <StepShell {...shell} layout="center" eyebrow="Tu n'es pas le premier" footer={<GoButton onClick={onNext} />}>
      <p className="bg-gradient-to-b from-white to-accent bg-clip-text pb-2 font-display text-[clamp(64px,19vw,104px)] font-bold leading-none tracking-[-0.05em] text-transparent tabular-nums">
        +<CountUp value={TRUSTED_COUNT} format={(n) => Math.round(n).toLocaleString("fr-FR")} />
      </p>
      <p className="mx-auto mt-2 max-w-[30ch] text-balance font-body text-[19px] leading-[1.5] text-ink">
        personnes nous ont fait confiance pour créer leur SaaS.
      </p>
      <p className="mx-auto mt-3 max-w-[34ch] text-balance font-body text-[14.5px] leading-[1.5] text-ink-faint">
        Et certaines n&apos;ont pas seulement créé&nbsp;: elles ont généré leurs premiers revenus.
      </p>
      <div className="mt-7 flex justify-center pl-3" aria-hidden>
        {REVIEWS.slice(0, 5).map((r, i) => (
          <motion.span
            key={r.name}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 + i * 0.08, duration: 0.4, ease: EASE }}
            className="-ml-3 rounded-full border-2 border-[#0f1013]"
          >
            <ReviewAvatar review={r} className="size-[42px]" />
          </motion.span>
        ))}
      </div>
      <figure className="mx-auto mt-8 max-w-[40ch] border-t border-white/[0.07] pt-7">
        <blockquote className="font-display text-[19px] font-medium leading-[1.4] tracking-[-0.01em] text-ink">« {featured.quote} »</blockquote>
        <figcaption className="mt-3 font-body text-[14px] text-ink-faint">{featured.name}</figcaption>
      </figure>
    </StepShell>
  );
}

export function Saas101Screen({ shell, onNext }: StoryProps) {
  return (
    <StepShell {...shell} eyebrow="En trente secondes" title="Un SaaS, c'est quoi ?" footer={<GoButton onClick={onNext}>Compris</GoButton>}>
      <p className="font-body text-[16px] leading-[1.6] text-ink-muted">
        Un site qui t&apos;appartient, que tu crées avec nos outils, et sur lequel des gens viennent acheter ton service. Tu l&apos;ouvres une fois,
        tes vidéos marketing (dont on t&apos;écrit les scripts) y amènent les visiteurs, et il encaisse pendant que tu dors.
      </p>
      <div className={cn(CARD, "mt-5 flex gap-3.5 rounded-[14px] p-4")}>
        <span className="flex size-[26px] shrink-0 items-center justify-center rounded-[8px] border border-success font-mono text-[12px] text-success">1</span>
        <div>
          <h2 className="font-display text-[17px] font-semibold tracking-[-0.015em] text-ink">Le revenu se répète</h2>
          <p className="mt-1.5 font-body text-[14.5px] leading-[1.55] text-ink-muted">
            Vendre une fois rapporte une fois. Un abonnement à 49 € rapporte 49 € chaque mois. À ce prix, 62 clients font 3 000 € par mois.
          </p>
        </div>
      </div>
    </StepShell>
  );
}

const ANALYSIS_STEPS = ["Identification de ta niche", "Calcul du potentiel de croissance", "Création du plan personnalisé"];
const ANALYSIS_MS = 5200;

/** For someone with a site already: their strong point and what to work on, from their answers. */
export function AnalysisScreen({ shell, answers, onNext }: StoryProps & { answers: Answers }) {
  const [progress, setProgress] = useState(0);
  const done = progress >= 100;
  useEffect(() => {
    const started = performance.now();
    const id = window.setInterval(() => {
      const p = Math.min(100, ((performance.now() - started) / ANALYSIS_MS) * 100);
      setProgress(p);
      if (p >= 100) window.clearInterval(id);
    }, 60);
    return () => window.clearInterval(id);
  }, []);
  const { strong, weak } = diagnose(answers);
  return (
    <StepShell {...shell} eyebrow="Analyse du profil" title="On regarde ce que tu nous as dit." footer={done ? <GoButton onClick={onNext} /> : null}>
      <Checklist items={ANALYSIS_STEPS} progress={progress} />
      <div className="mt-6 h-1 overflow-hidden rounded-[3px] bg-white/[0.08]">
        <div className="h-full rounded-[3px] bg-accent" style={{ width: `${progress}%` }} />
      </div>
      {done ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} className="mt-6 flex flex-col gap-3">
          {[
            { title: "Ton point fort", text: strong, tone: "border-l-success" },
            { title: "Ton point à améliorer", text: weak, tone: "border-l-accent" },
          ].map((item) => (
            <div key={item.title} className={cn(CARD, "rounded-r-[14px] border-l-2 px-[22px] py-5", item.tone)}>
              <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-faint">{item.title}</p>
              <p className="font-body text-[15.5px] leading-[1.55] text-ink">{item.text}</p>
            </div>
          ))}
          <p className="font-body text-[13px] text-ink-faint">Établi à partir de tes réponses.</p>
        </motion.div>
      ) : (
        <ReviewCarousel className="mt-6" />
      )}
    </StepShell>
  );
}

/** Lines ticked one after the other as `progress` (0-100) goes. */
function Checklist({ items, progress }: { items: string[]; progress: number }) {
  const done = progress >= 100 ? items.length : Math.floor((progress / 100) * items.length);
  return (
    <ol className="flex w-full flex-col gap-3 text-left">
      {items.map((label, i) => (
        <li key={label} className={cn("flex items-center gap-3 font-body text-[15px] transition-colors", i <= done ? "text-ink" : "text-ink-faint")}>
          <span
            className={cn(
              "flex size-[21px] shrink-0 items-center justify-center rounded-full border",
              i < done ? "border-success bg-success/[0.12] text-success" : i === done ? "animate-spin border-accent border-r-transparent" : "border-white/20"
            )}
          >
            {i < done ? <Check className="size-3" strokeWidth={3} /> : null}
          </span>
          {label}
        </li>
      ))}
    </ol>
  );
}

const RING = 2 * Math.PI * 54;

/** The calculation, with two yes/no questions popping up on the way. */
export function LoadingScreen({
  shell,
  answers,
  onAnswer,
  onNext,
}: {
  shell: ShellProps;
  answers: Answers;
  onAnswer: (patch: Answers) => Answers;
  onNext: (answers?: Answers) => void;
}) {
  const [progress, setProgress] = useState(0);
  const [lever, setLever] = useState<number | null>(null);
  const progressRef = useRef(0);
  const doneTimer = useRef<number | undefined>(undefined);
  const asked = useRef<Set<number>>(new Set());
  // Read at the end of the ring: the latest answers and callback, without
  // restarting the timers every render.
  const latest = useRef({ answers, onNext });
  useEffect(() => {
    latest.current = { answers, onNext };
  }, [answers, onNext]);

  useEffect(() => {
    if (lever !== null) return;
    const thresholds = [30, 50];
    const id = window.setInterval(() => {
      const current = progressRef.current;
      const next = Math.min(100, current + 0.9);
      // Pause on each question as the ring passes its threshold.
      const stop = thresholds.findIndex((t, i) => current < t && next >= t && !asked.current.has(i));
      if (stop !== -1) {
        asked.current.add(stop);
        progressRef.current = thresholds[stop];
        setProgress(thresholds[stop]);
        setLever(stop);
        return;
      }
      progressRef.current = next;
      setProgress(next);
      if (next >= 100) {
        window.clearInterval(id);
        doneTimer.current = window.setTimeout(() => latest.current.onNext(latest.current.answers), 700);
      }
    }, 60);
    return () => window.clearInterval(id);
  }, [lever]);

  // Going back mid-countdown must not fire the jump forward afterwards.
  useEffect(() => () => window.clearTimeout(doneTimer.current), []);

  return (
    <StepShell
      {...shell}
      onBack={undefined}
      layout="center"
      eyebrow="Calcul en cours"
      title="On assemble ta projection."
      subtitle={<span className="text-[15px]">Encore deux questions pendant que ça tourne.</span>}
    >
      <div className="mx-auto flex max-w-[460px] flex-col items-center">
        <div className="relative size-[170px]">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
            <circle cx="60" cy="60" r="54" fill="none" strokeWidth="6" className="stroke-white/[0.08]" />
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              strokeWidth="6"
              strokeLinecap="round"
              className="stroke-accent"
              strokeDasharray={RING}
              strokeDashoffset={RING * (1 - progress / 100)}
            />
          </svg>
          <p className="absolute inset-0 flex flex-col items-center justify-center font-display font-semibold leading-none text-ink tabular-nums">
            <span className="text-[34px] tracking-[-0.03em]">{Math.round(progress)}</span>
            <span className="mt-1 text-[14px] text-ink-faint">%</span>
          </p>
        </div>
        <div className="mt-8 w-full">
          <Checklist items={LOADING_STEPS} progress={progress} />
        </div>
        <ReviewCarousel className="mt-6 w-full" />
      </div>

      <AnimatePresence>
        {lever !== null ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-5 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 30, scale: 0.96 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="lever-question"
              className={cn(CARD, "w-full max-w-sm rounded-[20px] p-6 text-center shadow-[0_40px_100px_-30px_#000]")}
            >
              <p id="lever-question" className="text-balance font-display text-[21px] font-semibold leading-snug tracking-[-0.02em] text-ink">
                {LEVERS[lever].question}
              </p>
              <p className="mt-2.5 font-body text-[14.5px] leading-[1.55] text-ink-muted">{LEVERS[lever].detail}</p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {(["non", "oui"] as const).map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => {
                      onAnswer({ [`lever_${LEVERS[lever].id}`]: choice });
                      setLever(null);
                    }}
                    className={cn(
                      "rounded-[8px] border py-3.5 font-body text-[15px] font-semibold transition-transform active:scale-[0.97]",
                      choice === "oui" ? "border-transparent bg-white text-[#0a0a0d]" : "border-white/[0.13] bg-[#15161b] text-ink"
                    )}
                  >
                    {choice === "oui" ? "Oui" : "Non"}
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </StepShell>
  );
}

const SOURCE_COLORS: Record<string, string> = { produit: "#eef0f3", influenceurs: "#a78bfa", clippers: "#32d74b" };

/** What their goal looks like in customers and by source. A scenario, said as such. */
export function ProjectionScreen({ shell, answers, onNext }: StoryProps & { answers: Answers }) {
  const { sources, low, high, customers, price, goal } = projection(answers);
  const total = sources.reduce((sum, s) => sum + s.low + s.high, 0) || 1;
  const stats = [
    { value: customers.toLocaleString("fr-FR"), label: "clients" },
    { value: euros(price), label: "par mois" },
    { value: euros(goal), label: "ton objectif" },
  ];
  return (
    <StepShell {...shell} layout="left" footer={<GoButton onClick={onNext} />}>
      <div className={cn(CARD, "rounded-[20px] p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)] sm:p-8")}>
        <h1 className="font-display text-[24px] font-bold tracking-[-0.035em] text-ink sm:text-[32px]">Ton potentiel</h1>
        <p className="mt-3 bg-gradient-to-b from-white from-40% to-[#9aa4b8] bg-clip-text pb-1 font-display text-[clamp(38px,11vw,72px)] font-extrabold leading-[0.98] tracking-[-0.055em] text-transparent tabular-nums">
          <span className="whitespace-nowrap">{euros(low)}</span> <em className="text-[0.5em] font-semibold not-italic tracking-[-0.02em]">à</em>{" "}
          <span className="whitespace-nowrap">{euros(high)}</span>
        </p>
        <p className="mt-1 font-body text-[14px] text-ink-faint">par mois</p>
        <div className="mt-4 flex h-[22px] gap-1">
          {sources.map((s, i) => (
            <motion.span
              key={s.id}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.25 + i * 0.15, duration: 0.55, ease: EASE }}
              className="origin-left rounded-[5px]"
              style={{ flex: (s.low + s.high) / total, background: SOURCE_COLORS[s.id] }}
            />
          ))}
        </div>
        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/[0.07] pt-5">
          {stats.map((s) => (
            <div key={s.label}>
              <b className="block font-display text-[20px] font-bold tracking-[-0.03em] text-ink tabular-nums sm:text-[24px]">{s.value}</b>
              <span className="font-body text-[12.5px] text-ink-faint">{s.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {sources.map((s) => (
          <div key={s.id} className="flex items-center gap-3 rounded-[14px] border border-white/[0.07] bg-[#0f1013] px-4 py-[11px]">
            <i className="size-2.5 shrink-0 rounded-full" style={{ background: SOURCE_COLORS[s.id] }} />
            <span className="flex-1 font-body text-[14.5px] text-ink">{s.label}</span>
            <span className="whitespace-nowrap font-body text-[14px] text-ink-muted tabular-nums">
              {euros(s.low)} – {euros(s.high)}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-4 font-body text-[13px] text-ink-faint">Scénario, pas une promesse.</p>
    </StepShell>
  );
}

export function DiagnosisScreen({ shell, onNext }: StoryProps) {
  return (
    <StepShell
      {...shell}
      layout="center"
      eyebrow="Ce qui te bloque"
      title={<span className="text-[1.25em] lg:text-[1.1em]">Il te manque la méthode</span>}
      soft={<span className="text-[1.25em] lg:text-[1.1em]">et les outils clé en main.</span>}
      footer={<GoButton onClick={onNext} />}
    >
      <p className="mx-auto max-w-[460px] text-balance rounded-[14px] border border-success/35 bg-success/[0.07] px-5 py-4 font-body text-[16px] leading-[1.5] text-ink">
        Pas d&apos;inquiétude&nbsp;: SaaSFounder s&apos;en occupe avec toi, étape par étape.
      </p>
    </StepShell>
  );
}

export function AccountScreen({ shell, onDone }: { shell: ShellProps; onDone: () => void | Promise<void> }) {
  return (
    <StepShell
      {...shell}
      layout="center"
      icon={
        <span className={cn(CARD, "mb-5 flex size-[52px] items-center justify-center rounded-[14px] text-accent")}>
          <Mail className="size-6" strokeWidth={1.75} />
        </span>
      }
      title={<>Entre ton email</>}
      soft="pour débloquer tes résultats."
    >
      <div className="mx-auto w-full max-w-[420px] text-left">
        <SignupForm onSuccess={onDone} bare />
        <p className="mt-5 text-center font-body text-[13.5px] text-ink-faint">
          Déjà un compte ?{" "}
          <Link href="/connexion?next=/commencer" className="text-ink-muted underline underline-offset-2 hover:text-ink">
            Se connecter
          </Link>
        </p>
      </div>
    </StepShell>
  );
}

/** Right after signup: a customer's payments dashboard, before launch and a month later. */
export function BeforeAfterScreen({ shell, onNext }: StoryProps) {
  const view = "overflow-hidden rounded-[12px] border border-white/[0.13]";
  const caption = "mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-faint";
  return (
    <StepShell {...shell} layout="center" eyebrow="Ils sont passés par là" title="Avant, après." footer={<GoButton onClick={onNext} />}>
      <div className="mx-auto grid max-w-[720px] items-center gap-2.5 lg:grid-cols-[1fr_auto_1fr] lg:gap-3.5">
        <figure>
          <div className={view}>
            <Image src="/temoignages/stripe-avant.png" alt="Tableau de bord Stripe d'un client avant son lancement : 0 €, 0 paiement, 0 client" width={2103} height={748} className="h-auto w-full" />
          </div>
          <figcaption className={caption}>Avant</figcaption>
        </figure>
        <span aria-hidden className="mx-auto flex size-9 rotate-90 items-center justify-center rounded-full border border-white/[0.13] text-[18px] text-accent lg:rotate-0">
          →
        </span>
        <figure>
          <div className={view}>
            <Image src="/temoignages/stripe-apres.jpg" alt="Le même tableau de bord un mois plus tard : 1 077,34 €, 44 paiements, 48 clients dans la journée" width={1080} height={333} className="h-auto w-full" />
          </div>
          <figcaption className={caption}>Un mois plus tard</figcaption>
        </figure>
      </div>
      <p className="mx-auto mt-5 max-w-[460px] font-body text-[14.5px] leading-[1.55] text-ink-muted">
        Le tableau de bord de paiement d&apos;un client, un mois après son lancement. C&apos;est le résultat que tu peux viser.
      </p>
    </StepShell>
  );
}

export function CapScreen({ shell, onNext }: StoryProps) {
  return (
    <StepShell
      {...shell}
      layout="center"
      eyebrow="Ton cap"
      title={<>C&apos;est tout à fait réaliste.</>}
      soft="Et on va le faire avec toi."
      footer={<GoButton onClick={onNext} />}
    />
  );
}

/** Their first name from the account just created (email signup or Google). */
function useFirstName() {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      const meta = (data.session?.user.user_metadata ?? {}) as Record<string, unknown>;
      const raw = String(meta.first_name || meta.given_name || meta.full_name || meta.name || "").trim();
      if (raw) setName(raw.split(/\s+/)[0]);
    });
  }, []);
  return name;
}

const ROADMAP = [
  "On trouve ton idée, on écrit ton site prêt",
  "On prépare tes vidéos marketing\u00a0: les idées et les scripts",
  "Tout est guidé et suivi dans SaaSFounder",
];

export function RoadmapScreen({ shell, onNext }: StoryProps) {
  const name = useFirstName();
  return (
    <StepShell
      {...shell}
      eyebrow="Ce qu'on fait maintenant"
      title={
        <>
          {name ? `${name}, voilà` : "Voilà"} comment on t&apos;amène <span className="text-accent">à tes premiers revenus.</span>
        </>
      }
      footer={<GoButton onClick={onNext} />}
    >
      <ol className="flex flex-col gap-3">
        {ROADMAP.map((title, i) => (
          <motion.li
            key={title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.14, duration: 0.5, ease: EASE }}
            className="flex flex-col gap-3 rounded-[16px] border border-white/[0.09] bg-[radial-gradient(520px_160px_at_100%_0%,rgba(50,215,75,0.07),transparent_70%)] px-[22px] py-5 sm:flex-row sm:items-center sm:gap-[18px]"
          >
            <span className="flex size-[42px] shrink-0 items-center justify-center rounded-[12px] border border-success bg-success/10 font-mono text-[14px] font-medium text-success">
              0{i + 1}
            </span>
            <h2 className="font-display text-[18px] font-semibold leading-snug tracking-[-0.02em] text-ink lg:text-[20px]">{title}</h2>
          </motion.li>
        ))}
      </ol>
    </StepShell>
  );
}

export function GuaranteeScreen({ shell, onNext }: StoryProps) {
  return (
    <StepShell
      {...shell}
      layout="left"
      icon={
        <span className="mb-[22px] flex size-14 items-center justify-center rounded-full border border-accent bg-accent/[0.09] text-accent">
          <ShieldCheck className="size-6" strokeWidth={1.6} />
        </span>
      }
      eyebrow="Avant d'aller plus loin"
      title="On a une promesse à te faire."
      footer={<GoButton onClick={onNext}>J&apos;ai compris</GoButton>}
    >
      <p className="-mt-3 max-w-[620px] text-balance font-display text-[19px] font-medium leading-[1.35] tracking-[-0.02em] text-ink-muted lg:text-[24px]">
        Si tu n&apos;arrives pas à générer tes premiers revenus <strong className="font-semibold text-ink">en 48 heures</strong>, on te rembourse{" "}
        <strong className="font-semibold text-ink">intégralement</strong>.
      </p>
      <p className="mt-4 font-body text-[13px] text-ink-faint">
        Sous conditions.{" "}
        <Link href="/remboursement" target="_blank" className="underline underline-offset-2 hover:text-ink">
          Les voir
        </Link>
      </p>
    </StepShell>
  );
}
