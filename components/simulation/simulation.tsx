"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion } from "framer-motion";
import { ArrowLeft, Bot, CalendarDays, CalendarRange, Check, Flame, Hand, Landmark, Loader2, Rocket, RotateCcw, Zap } from "lucide-react";
import { potential } from "@/components/onboarding/funnel";
import { cn } from "@/lib/utils";
import { SaasLanding } from "@/components/simulation/landing-pages";

// Replay of the creation flow for filming (on a computer or a phone):
// goal → first sale → price → payments → time → done for you → potential
// → generation → the SaaS online. Light mode, large type, the site's
// address always visible. Nothing is saved, tracked or charged.

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type Idea = { title: string; pitch: string; target: string; price: number; features: [string, string, string]; color: string };

const IDEAS: Idea[] = [
  {
    title: "RelanceFacture",
    pitch: "Tes factures impayées relancées toutes seules.",
    target: "Pour les freelances qui perdent des heures à courir après leurs clients.",
    price: 29,
    features: ["Relances e-mail et SMS automatiques", "Suivi des paiements en direct", "Rappels polis, puis fermes"],
    color: "#2563eb",
  },
  {
    title: "AvisBoost",
    pitch: "Plus d'avis Google, sans rien demander à la main.",
    target: "Pour les commerces de quartier qui veulent remonter sur Google Maps.",
    price: 39,
    features: ["SMS d'avis après chaque visite", "Réponses aux avis écrites par l'IA", "Tableau de bord de ta note"],
    color: "#16a34a",
  },
  {
    title: "AgendaCoiff",
    pitch: "Les rendez-vous de ton salon, réservés en ligne 24 h/24.",
    target: "Pour les coiffeurs et barbiers qui répondent au téléphone toute la journée.",
    price: 35,
    features: ["Réservation en ligne en 30 secondes", "Rappels SMS anti-lapin", "Acompte à la réservation"],
    color: "#db2777",
  },
  {
    title: "MenuFlash",
    pitch: "Le menu de ton resto en QR code, traduit en 12 langues.",
    target: "Pour les restaurants qui accueillent des touristes.",
    price: 19,
    features: ["Menu modifiable en 1 clic", "Traduction automatique", "Plats du jour mis en avant"],
    color: "#ea580c",
  },
  {
    title: "CoachPlan",
    pitch: "Tes programmes sportifs envoyés et suivis automatiquement.",
    target: "Pour les coachs qui gèrent leurs clients sur WhatsApp et Excel.",
    price: 29,
    features: ["Programmes générés par l'IA", "Suivi des séances de chaque client", "Paiement de l'abonnement intégré"],
    color: "#7c3aed",
  },
  {
    title: "AnnonceImmo",
    pitch: "Une annonce immobilière qui vend, écrite en 10 secondes.",
    target: "Pour les agents immobiliers qui publient des dizaines d'annonces.",
    price: 49,
    features: ["Annonce écrite à partir des photos", "Publiée sur tous les portails", "Version anglaise incluse"],
    color: "#0891b2",
  },
];

const STEPS = ["intro", "goal", "deadline", "price", "payments", "hours", "doneForYou", "potential", "build", "live"] as const;
type StepId = (typeof STEPS)[number];
const COUNTED = 8; // goal … build

type Choice = { id: string; label: string; detail?: string; icon?: React.ReactNode; badge?: string };

/** A coloured icon tile, so each answer reads at a glance. */
const TILE = (Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>, bg: string, fg: string) => (
  <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px]" style={{ background: bg, color: fg }}>
    <Icon className="size-6" strokeWidth={2.2} />
  </span>
);

/** A price or time tile: the value itself, big, on a tinted square. */
const VALUE_TILE = (text: string, bg: string, fg: string) => (
  <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] font-display text-[15px] font-bold tabular-nums" style={{ background: bg, color: fg }}>
    {text}
  </span>
);

// The real marks (Simple Icons paths), on each brand's own colour.
const BRAND_PATHS = {
  paypal: "M15.607 4.653H8.941L6.645 19.251H1.82L4.862 0h7.995c3.754 0 6.375 2.294 6.473 5.513-.648-.478-2.105-.86-3.722-.86m6.57 5.546c0 3.41-3.01 6.853-6.958 6.853h-2.493L11.595 24H6.74l1.845-11.538h3.592c4.208 0 7.346-3.634 7.153-6.949a5.24 5.24 0 0 1 2.848 4.686M9.653 5.546h6.408c.907 0 1.942.222 2.363.541-.195 2.741-2.655 5.483-6.441 5.483H8.714Z",
  stripe: "M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z",
  revolut: "M20.9133 6.9566C20.9133 3.1208 17.7898 0 13.9503 0H2.424v3.8605h10.9782c1.7376 0 3.177 1.3651 3.2087 3.043.016.84-.2994 1.633-.8878 2.2324-.5886.5998-1.375.9303-2.2144.9303H9.2322a.2756.2756 0 0 0-.2755.2752v3.431c0 .0585.018.1142.052.1612L16.2646 24h5.3114l-7.2727-10.094c3.6625-.1838 6.61-3.2612 6.61-6.9494zM6.8943 5.9229H2.424V24h4.4704z",
};

const BRAND = (path: string, bg: string) => (
  <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] lg:size-12" style={{ background: bg }}>
    <svg viewBox="0 0 24 24" className="size-6 fill-white" aria-hidden>
      <path d={path} />
    </svg>
  </span>
);

const DEADLINES: Choice[] = [
  { id: "aujourdhui", label: "Aujourd'hui", detail: "Je veux aller vite", icon: TILE(Zap, "#fef3c7", "#b45309") },
  { id: "semaine", label: "Cette semaine", detail: "Le bon rythme pour démarrer", icon: TILE(Rocket, "#dbeafe", "#1d4ed8"), badge: "Conseillé" },
  { id: "mois", label: "Ce mois-ci", detail: "Tranquillement mais sûrement", icon: TILE(CalendarDays, "#dcfce7", "#15803d") },
  { id: "3mois", label: "D'ici 3 mois", detail: "À côté de mes études ou de mon job", icon: TILE(CalendarRange, "#f3e8ff", "#7e22ce") },
];
const PRICE_COLORS: Record<number, [string, string, string]> = {
  9: ["#f1f5f9", "#334155", "Pour démarrer facilement"],
  19: ["#dbeafe", "#1d4ed8", "Le prix d'un abonnement classique"],
  29: ["#dcfce7", "#15803d", "Le meilleur équilibre"],
  49: ["#fef3c7", "#b45309", "Pour les pros"],
  99: ["#fee2e2", "#b91c1c", "Haut de gamme, moins de clients"],
};
const PRICES: Choice[] = [9, 19, 29, 49, 99].map((p) => ({
  id: String(p),
  label: `${p} € par mois`,
  detail: PRICE_COLORS[p][2],
  icon: VALUE_TILE(`${p}€`, PRICE_COLORS[p][0], PRICE_COLORS[p][1]),
  badge: p === 29 ? "Recommandé" : undefined,
}));
const PAYMENTS: Choice[] = [
  { id: "stripe", label: "Stripe", detail: "La référence pour les abonnements", icon: BRAND(BRAND_PATHS.stripe, "#635BFF") },
  { id: "paypal", label: "PayPal", detail: "Tes clients paient en 2 clics", icon: BRAND(BRAND_PATHS.paypal, "#002991") },
  { id: "revolut", label: "Revolut", detail: "Reçu directement sur ton appli", icon: BRAND(BRAND_PATHS.revolut, "#191C1F") },
  {
    id: "banque",
    label: "Compte bancaire",
    detail: "Virement sur ton IBAN",
    icon: (
      <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-neutral-200 lg:size-12">
        <Landmark className="size-7 text-black lg:size-7" strokeWidth={1.8} />
      </span>
    ),
  },
];
const HOURS: Choice[] = [
  { id: "30min", label: "30 min par jour", detail: "Entre deux cours ou le soir", icon: VALUE_TILE("30m", "#f1f5f9", "#334155") },
  { id: "1h", label: "1 h par jour", detail: "Le bon rythme pour avancer", icon: VALUE_TILE("1h", "#dbeafe", "#1d4ed8"), badge: "Conseillé" },
  { id: "2h", label: "2 h par jour", detail: "Pour aller plus vite", icon: VALUE_TILE("2h", "#dcfce7", "#15803d") },
  { id: "3h", label: "3 h et plus", detail: "J'y vais à fond", icon: TILE(Flame, "#ffedd5", "#c2410c") },
];
const YES_NO: Choice[] = [
  { id: "oui", label: "Oui, automatisé", detail: "Le site, le paiement et les vidéos sont préparés pour moi", icon: TILE(Bot, "#dcfce7", "#15803d"), badge: "Recommandé" },
  { id: "non", label: "Non, je fais tout moi-même", detail: "Je code et je configure tout seul", icon: TILE(Hand, "#f1f5f9", "#334155") },
];

const LABELS: Record<string, string> = {
  paypal: "PayPal",
  revolut: "Revolut",
  stripe: "Stripe",
  banque: "ton compte bancaire",
  aujourdhui: "aujourd'hui",
  semaine: "cette semaine",
  mois: "ce mois-ci",
  "3mois": "d'ici 3 mois",
  "30min": "30 min par jour",
  "1h": "1 h par jour",
  "2h": "2 h par jour",
  "3h": "3 h et plus par jour",
};

const eur = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} €`;

function slug(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** When the first sale "can land", from today's real date and their answer. */
function firstSale(deadline: string | undefined) {
  if (deadline === "aujourdhui") return { lead: "Ta première vente peut tomber", when: "dès ce soir" };
  const days = deadline === "mois" ? 4 : deadline === "3mois" ? 18 : 1;
  const date = new Date();
  date.setDate(date.getDate() + days);
  const label = date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return { lead: "Ta première vente peut tomber", when: days === 1 ? `dès demain, ${label}` : `dès le ${label}` };
}

/* ───────────────────────── layout ───────────────────────── */

function Frame({
  index,
  onBack,
  kicker,
  title,
  subtitle,
  children,
  footer,
}: {
  index?: number;
  onBack?: () => void;
  kicker?: string;
  title?: React.ReactNode;
  subtitle?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  // Phone: exactly one screen (a 9:16 screen recording), header on top, the
  // button pinned at the bottom, the middle scrolling only if it must.
  // Computer: one centred column, unchanged.
  return (
    <div className="mx-auto flex h-[100dvh] w-full max-w-xl flex-col px-5 pt-4 lg:h-auto lg:min-h-screen lg:max-w-3xl lg:pb-8 lg:pt-7">
      <div className="flex shrink-0 items-center justify-between gap-4 lg:flex-col lg:gap-4">
        <span className="font-display text-[26px] font-bold leading-none tracking-[-0.04em] text-black lg:text-[48px]">SaaSFounder.eu</span>
        {index !== undefined && (
          <span className="font-mono text-[15px] font-semibold text-neutral-500 lg:hidden">
            {index} / {COUNTED}
          </span>
        )}
      </div>
      {index !== undefined && (
        <div className="mt-3 h-2 shrink-0 overflow-hidden rounded-full bg-black/10 lg:mx-auto lg:mt-0 lg:hidden">
          <motion.div
            className="h-full rounded-full bg-black"
            initial={false}
            animate={{ width: `${(index / COUNTED) * 100}%` }}
            transition={{ duration: 0.5, ease: EASE }}
          />
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-4 [scrollbar-width:none] lg:justify-center lg:overflow-visible lg:pb-0 lg:text-center [&::-webkit-scrollbar]:hidden">
        <div className="mt-2 h-6 shrink-0 lg:mt-0 lg:h-7">
          {onBack && (
            <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-[15px] font-medium text-neutral-500 lg:mx-auto lg:text-[14px]">
              <ArrowLeft className="size-4" /> Retour
            </button>
          )}
        </div>
        {index !== undefined && (
          <div className="mx-auto mt-2 hidden w-full max-w-sm items-center gap-3 lg:flex">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/10">
              <motion.div
                className="h-full rounded-full bg-black"
                initial={false}
                animate={{ width: `${(index / COUNTED) * 100}%` }}
                transition={{ duration: 0.5, ease: EASE }}
              />
            </div>
            <span className="font-mono text-[13px] font-semibold text-neutral-500">
              {index} / {COUNTED}
            </span>
          </div>
        )}
        {kicker && <p className="mt-2 text-[13px] font-bold uppercase tracking-[0.14em] text-neutral-500 lg:mt-5 lg:text-[13px]">{kicker}</p>}
        {title && (
          <h1 className="mt-1.5 font-display text-[30px] font-bold leading-[1.06] tracking-[-0.035em] text-black lg:mt-2 lg:text-[36px]">{title}</h1>
        )}
        {subtitle && <p className="mt-2 text-[17px] leading-snug text-neutral-600 lg:mt-3 lg:text-[17px]">{subtitle}</p>}
        <div className="mt-5 lg:mt-6">{children}</div>
        {footer && <div className="hidden lg:mt-6 lg:flex lg:justify-center">{footer}</div>}
      </div>
      {footer && <div className="shrink-0 pb-[max(env(safe-area-inset-bottom),1rem)] pt-2 lg:hidden">{footer}</div>}
    </div>
  );
}

function BigButton({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-[60px] w-full items-center justify-center gap-2 rounded-[18px] bg-black text-[19px] font-bold text-white transition-transform active:scale-[0.97] disabled:opacity-30 lg:h-14 lg:w-auto lg:min-w-[340px] lg:px-10 lg:text-[18px]"
    >
      {children}
    </button>
  );
}

const COLS: Record<number, string> = { 2: "lg:grid-cols-2", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5" };

/** Stacked on a phone, side by side on a computer. */
function Choices({ options, value, onPick }: { options: Choice[]; value?: string; onPick: (id: string) => void }) {
  return (
    <div className={cn("grid grid-cols-1 gap-2.5 lg:gap-3", COLS[options.length])}>
      {options.map((o, idx) => {
        const active = value === o.id;
        return (
          <motion.button
            key={o.id}
            type="button"
            onClick={() => onPick(o.id)}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 + idx * 0.07, duration: 0.35, ease: EASE }}
            className={cn(
              "relative flex items-center gap-4 rounded-[18px] border-2 bg-white px-4 py-3 text-left transition-all active:scale-[0.98] lg:min-h-[140px] lg:flex-col lg:justify-center lg:gap-3 lg:px-6 lg:py-5 lg:text-center",
              active ? "border-black shadow-[0_10px_34px_-12px_rgba(0,0,0,0.45)]" : "border-black/10 hover:border-black/30"
            )}
          >
            {o.badge && (
              <span className="absolute -top-2.5 right-4 rounded-full bg-black px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">{o.badge}</span>
            )}
            {o.icon}
            <span className="flex-1 lg:flex-none">
              <span className="block text-[19px] font-bold leading-tight text-black lg:text-[22px]">{o.label}</span>
              {o.detail && <span className="block text-[14px] text-neutral-500 lg:text-[15px]">{o.detail}</span>}
            </span>
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full border-2 lg:size-7",
                active ? "border-black bg-black" : "border-black/20"
              )}
            >
              {active && <Check className="size-5 text-white" strokeWidth={3} />}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

/* ───────────────────────── screens ───────────────────────── */

function GoalScreen({ goal, setGoal, price, onNext }: { goal: number; setGoal: (n: number) => void; price: number; onNext: () => void }) {
  return (
    <Frame
      index={1}
      kicker="Ton objectif"
      title="Combien tu veux gagner par mois avec ton site ?"
      footer={<BigButton onClick={onNext}>Lancer mon business</BigButton>}
    >
      <div className="rounded-[28px] border-2 border-black/10 bg-white p-5 lg:px-8 lg:py-6 lg:text-center">
        <p className="bg-gradient-to-r from-emerald-500 via-green-600 to-emerald-700 bg-clip-text font-display text-[56px] font-bold leading-none tracking-[-0.04em] text-transparent tabular-nums lg:text-[64px]">
          {eur(goal)}
        </p>
        <p className="mt-1 text-[18px] text-neutral-500 lg:text-[18px]">par mois</p>
        <input
          type="range"
          min={500}
          max={30000}
          step={500}
          value={goal}
          onChange={(e) => setGoal(Number(e.target.value))}
          className="mt-6 h-3 w-full cursor-pointer accent-black lg:mt-8 lg:h-4"
          aria-label="Objectif mensuel"
        />
        <div className="mt-2 flex justify-between text-[15px] font-medium text-neutral-500 lg:text-[15px]">
          <span>500 €</span>
          <span>30 000 €</span>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-black/10 pt-4 lg:mt-6 lg:pt-6">
          {[
            { v: `${Math.ceil(goal / price)}`, l: "clients" },
            { v: eur(Math.round(goal / 30)), l: "par jour" },
            { v: `${Math.round((goal * 12) / 1000)} k€`, l: "par an" },
          ].map((s) => (
            <div key={s.l} className="rounded-[16px] bg-neutral-100 px-2 py-3 text-center">
              <p className="font-display text-[20px] font-bold leading-none text-black tabular-nums lg:text-[22px]">{s.v}</p>
              <p className="mt-1 text-[13px] text-neutral-500">{s.l}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[15px] leading-snug text-neutral-600">
          À {price} € par mois et par client, il te faut <strong className="text-black">{Math.ceil(goal / price)} clients</strong>.
        </p>
      </div>
    </Frame>
  );
}

function PotentialScreen({
  goal,
  price,
  idea,
  answers,
  onNext,
}: {
  goal: number;
  price: number;
  idea: Idea;
  answers: Record<string, string>;
  onNext: () => void;
}) {
  const result = potential({ revenueGoal: goal, found_idea: JSON.stringify({ title: idea.title, price_per_month: price }) } as never);
  const sale = firstSale(answers.deadline);
  const checks = [
    `Ton objectif : ${eur(goal)} par mois`,
    `Ta première vente : ${LABELS[answers.deadline] ?? "cette semaine"}`,
    `Ton prix : ${price} € par mois`,
    `Tes paiements : ${LABELS[answers.payments] ?? "PayPal"}`,
    `Ton temps : ${LABELS[answers.hours] ?? "1 h par jour"}`,
    `Automatisé : ${answers.doneForYou === "non" ? "non" : "oui"}`,
  ];
  const [show] = useState<"1" | "2" | "3">(() => {
    const v = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("anim");
    return v === "2" || v === "3" ? v : "1";
  });
  const [analysed, setAnalysed] = useState(false);
  const finish = useCallback(() => setAnalysed(true), []);
  const d: PotentialData = {
    goal,
    amount: result.amount,
    price,
    customers: result.customers,
    checks,
    saleLead: sale.lead,
    saleWhen: sale.when,
    ideaTitle: idea.title,
    onNext,
  };
  const { Analysis, Result } = POTENTIAL_SHOWS[show];
  return analysed ? <Result d={d} /> : <Analysis d={d} onDone={finish} />;
}

/* ───────────────────────── potential: 3 shows to pick from ───────────────────────── */
// Preview with /simulation?anim=1, 2 or 3. Each has its own analysis
// animation and its own result screen; the numbers are the same.

type PotentialData = {
  goal: number;
  amount: number;
  price: number;
  customers: number;
  checks: string[];
  saleLead: string;
  saleWhen: string;
  ideaTitle: string;
  onNext: () => void;
};

/** A number that glides from its last value to the new one. */
function Ticker({ value, format = eur, duration = 0.6 }: { value: number; format?: (n: number) => string; duration?: number }) {
  const [shown, setShown] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    const controls = animate(last.current, value, { duration, ease: EASE, onUpdate: (n) => setShown(Math.round(n)) });
    last.current = value;
    return () => controls.stop();
  }, [value, duration]);
  return <span className="tabular-nums">{format(shown)}</span>;
}

/** Steps through the checks, then calls onDone. */
function useSteps(count: number, ms: number, onDone: () => void, tail = 1000) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step >= count) {
      const id = window.setTimeout(onDone, tail);
      return () => window.clearTimeout(id);
    }
    const id = window.setTimeout(() => setStep((s) => s + 1), ms);
    return () => window.clearTimeout(id);
  }, [step, count, ms, onDone, tail]);
  return step;
}

function CheckChips({ checks, step, dark }: { checks: string[]; step: number; dark?: boolean }) {
  return (
    <div className="mt-4 text-left">
      <p className={cn("flex items-center gap-2 text-[16px] font-semibold", dark ? "text-black" : "text-black")}>
        {step < checks.length ? <Loader2 className="size-4 animate-spin text-neutral-400" /> : <Check className="size-4 text-emerald-600" strokeWidth={3} />}
        {step < checks.length ? checks[step] : "Analyse terminée"}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {checks.slice(0, step).map((c) => (
          <motion.span
            key={c}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-800"
          >
            <Check className="size-3" strokeWidth={3} /> {c.split(" : ")[1]}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

const DISCLAIMER = <p className="mt-3 text-center text-[13px] text-neutral-500">Scénario calculé sur tes réponses, pas une promesse de revenus.</p>;

/* ── 1. Radar: we scan the market for your future customers ── */

const RADAR_DOTS = Array.from({ length: 34 }, (_, i) => {
  const a = (((i * 137.5) % 360) * Math.PI) / 180;
  const r = 0.22 + ((i * 53) % 72) / 100;
  return { x: 50 + Math.cos(a) * r * 44, y: 50 + Math.sin(a) * r * 44 };
});

function RadarAnalysis({ d, onDone }: { d: PotentialData; onDone: () => void }) {
  const step = useSteps(d.checks.length, 800, onDone);
  const share = step / d.checks.length;
  return (
    <Frame index={7} kicker="Analyse en cours" title="On cherche tes futurs clients…">
      <div className="relative mx-auto aspect-square w-full max-w-[330px] overflow-hidden rounded-full bg-[#04110b] shadow-[0_0_90px_-12px_rgba(16,185,129,0.75)]">
        {[0.25, 0.5, 0.75, 1].map((r) => (
          <span key={r} className="absolute rounded-full border border-emerald-400/20" style={{ inset: `${(1 - r) * 50}%` }} />
        ))}
        <span className="absolute inset-x-0 top-1/2 h-px bg-emerald-400/15" />
        <span className="absolute inset-y-0 left-1/2 w-px bg-emerald-400/15" />
        <motion.div
          className="absolute inset-0"
          style={{ background: "conic-gradient(from 0deg, rgba(52,211,153,0.55), rgba(52,211,153,0) 22%)" }}
          animate={{ rotate: 360 }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "linear" }}
        />
        {RADAR_DOTS.slice(0, Math.round(RADAR_DOTS.length * share)).map((p, i) => (
          <motion.span
            key={i}
            className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-300 shadow-[0_0_12px_3px_rgba(110,231,183,0.8)]"
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.9, 1] }}
            transition={{ duration: 0.5 }}
          />
        ))}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="rounded-full bg-[#04110b]/80 px-4 py-2 text-center backdrop-blur-sm">
            <span className="block font-display text-[54px] font-bold leading-none text-white">
              <Ticker value={Math.round(d.customers * share)} format={(n) => String(n)} />
            </span>
            <span className="text-[13px] font-semibold uppercase tracking-[0.16em] text-emerald-300">clients trouvés</span>
          </span>
        </div>
      </div>
      <CheckChips checks={d.checks} step={step} />
    </Frame>
  );
}

function RadarResult({ d }: { d: PotentialData }) {
  const above = Math.round(((d.amount - d.goal) / d.goal) * 100);
  const notes = [
    { when: d.saleWhen, text: `Nouveau client · +${d.price},00 €` },
    { when: "le lendemain", text: `Nouveau client · +${d.price},00 €` },
    { when: "la semaine d'après", text: `3 nouveaux clients · +${d.price * 3},00 €` },
  ];
  return (
    <Frame index={7} footer={<BigButton onClick={d.onNext}>Lancer mon business</BigButton>}>
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="relative overflow-hidden rounded-[30px] bg-[#04110b] p-6 text-center text-white"
      >
        <motion.span
          className="absolute left-1/2 top-[30%] size-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/30 blur-3xl"
          animate={{ scale: [0.9, 1.15, 0.9] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
        <p className="relative text-[13px] font-bold uppercase tracking-[0.2em] text-emerald-300">Ton potentiel</p>
        <p className="relative mt-2 bg-gradient-to-b from-white via-emerald-100 to-emerald-400 bg-clip-text font-display text-[60px] font-bold leading-none tracking-[-0.04em] text-transparent">
          <Ticker value={d.amount} duration={1.6} />
        </p>
        <p className="relative mt-1 text-[16px] text-white/70">par mois</p>
        <motion.span
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.4 }}
          className="relative mt-3 inline-block rounded-full bg-emerald-400 px-3 py-1 text-[13px] font-bold text-[#04110b]"
        >
          +{above} % au-dessus de ton objectif
        </motion.span>
        <div className="relative mt-5 space-y-2 text-left">
          {notes.map((n, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 1.8 + i * 0.6, type: "spring", stiffness: 300, damping: 24 }}
              className="flex items-center gap-3 rounded-[18px] border border-white/10 bg-white/10 p-3 backdrop-blur-md"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-emerald-400 text-[#04110b]">
                <Check className="size-5" strokeWidth={3} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex justify-between text-[12px] text-white/60">
                  <span className="font-semibold text-white">Paiement reçu</span>
                  <span>{n.when}</span>
                </span>
                <span className="block truncate text-[14px] text-white/90">{n.text}</span>
              </span>
            </motion.div>
          ))}
        </div>
      </motion.div>
      {DISCLAIMER}
    </Frame>
  );
}

/* ── 2. Curve: your revenue drawn month by month, crossing your goal ── */

function curvePoints(amount: number) {
  return Array.from({ length: 12 }, (_, m) => {
    const rev = amount * Math.pow((m + 1) / 12, 1.7);
    return { x: 12 + (m / 11) * 276, y: 150 - (rev / amount) * 128, rev };
  });
}

function CurveChart({ d, progress, full }: { d: PotentialData; progress: number; full?: boolean }) {
  const pts = curvePoints(d.amount);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const goalY = 150 - (d.goal / d.amount) * 128;
  const crossed = pts.findIndex((p) => p.rev >= d.goal);
  const reached = progress * 11 >= crossed;
  const tip = pts[Math.min(11, Math.round(progress * 11))];
  return (
    <svg viewBox="0 0 300 165" className="w-full overflow-visible">
      <defs>
        <linearGradient id="curve-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
        </linearGradient>
        <clipPath id="curve-clip">
          <motion.rect x="0" y="0" height="165" initial={false} animate={{ width: 12 + progress * 280 }} transition={{ duration: 0.7, ease: EASE }} />
        </clipPath>
      </defs>
      {[0, 1, 2, 3].map((i) => (
        <line key={i} x1="12" x2="288" y1={22 + i * 42.7} y2={22 + i * 42.7} stroke="#000" strokeOpacity="0.06" />
      ))}
      <line x1="12" x2="288" y1={goalY} y2={goalY} stroke="#000" strokeOpacity="0.45" strokeDasharray="4 4" />
      <text x="288" y={goalY - 5} textAnchor="end" fontSize="9" fontWeight="700" fill="#525252">
        Ton objectif · {eur(d.goal)}
      </text>
      <g clipPath="url(#curve-clip)">
        <path d={`${line} L288,150 L12,150 Z`} fill="url(#curve-fill)" />
        <path d={line} fill="none" stroke="#059669" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {progress > 0 && (
        <motion.circle cx={tip.x} cy={tip.y} r="5" fill="#059669" animate={{ cx: tip.x, cy: tip.y }} transition={{ duration: 0.7, ease: EASE }} />
      )}
      {progress > 0 && (
        <motion.circle cx={tip.x} cy={tip.y} r="5" fill="none" stroke="#059669" animate={{ cx: tip.x, cy: tip.y, r: [5, 14], opacity: [0.8, 0] }} transition={{ duration: 1.2, repeat: Infinity }} />
      )}
      {reached && (
        <motion.g initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          <rect x={pts[crossed].x - 42} y={pts[crossed].y - 34} width="84" height="20" rx="10" fill="#000" />
          <text x={pts[crossed].x} y={pts[crossed].y - 20} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff">
            Objectif dépassé
          </text>
        </motion.g>
      )}
      {full && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
          <circle cx={pts[0].x} cy={pts[0].y} r="5" fill="#000" />
          <text x={pts[0].x + 8} y={pts[0].y - 8} fontSize="9.5" fontWeight="700" fill="#000">
            1re vente : {d.saleWhen}
          </text>
        </motion.g>
      )}
      {["M1", "M3", "M6", "M9", "M12"].map((m, i) => (
        <text key={m} x={12 + [0, 2, 5, 8, 11][i] * (276 / 11)} y="163" textAnchor="middle" fontSize="8.5" fill="#a3a3a3">
          {m}
        </text>
      ))}
    </svg>
  );
}

function CurveAnalysis({ d, onDone }: { d: PotentialData; onDone: () => void }) {
  const step = useSteps(d.checks.length, 800, onDone, 1300);
  const progress = step / d.checks.length;
  const month = Math.max(1, Math.round(progress * 12));
  return (
    <Frame index={7} kicker="Analyse en cours" title="On projette tes revenus…">
      <div className="rounded-[28px] border-2 border-black/10 bg-white p-5">
        <div className="flex items-end justify-between">
          <span className="text-[13px] font-bold uppercase tracking-[0.14em] text-neutral-500">Mois {month}</span>
          <span className="font-display text-[34px] font-bold leading-none text-black">
            <Ticker value={Math.round(curvePoints(d.amount)[month - 1].rev / 10) * 10} />
            <span className="ml-1 text-[14px] font-medium text-neutral-500">/ mois</span>
          </span>
        </div>
        <div className="mt-3">
          <CurveChart d={d} progress={progress} />
        </div>
      </div>
      <CheckChips checks={d.checks} step={step} />
    </Frame>
  );
}

function CurveResult({ d }: { d: PotentialData }) {
  const above = Math.round(((d.amount - d.goal) / d.goal) * 100);
  return (
    <Frame index={7} kicker="Ton potentiel" footer={<BigButton onClick={d.onNext}>Lancer mon business</BigButton>}>
      <div className="text-center">
        <p className="bg-gradient-to-r from-emerald-500 via-green-600 to-emerald-700 bg-clip-text font-display text-[60px] font-bold leading-none tracking-[-0.04em] text-transparent">
          <Ticker value={d.amount} duration={1.4} />
        </p>
        <p className="mt-1 text-[16px] text-neutral-600">
          par mois · <strong className="text-emerald-700">+{above} %</strong> au-dessus de ton objectif
        </p>
      </div>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-[28px] border-2 border-black/10 bg-white p-4">
        <CurveChart d={d} progress={1} full />
      </motion.div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[
          { v: String(d.customers), l: "clients" },
          { v: d.saleWhen, l: "1re vente" },
          { v: `${Math.round((d.amount * 12) / 1000)} k€`, l: "par an" },
        ].map((s, i) => (
          <motion.div
            key={s.l}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 + i * 0.15 }}
            className={cn("rounded-[16px] px-2 py-3 text-center", i === 1 ? "bg-black text-white" : "bg-white text-black")}
          >
            <p className="font-display text-[18px] font-bold leading-tight">{s.v}</p>
            <p className={cn("mt-0.5 text-[12px]", i === 1 ? "text-white/60" : "text-neutral-500")}>{s.l}</p>
          </motion.div>
        ))}
      </div>
      {DISCLAIMER}
    </Frame>
  );
}

/* ── 3. Live: the amount spins like a counter, then your payments arrive ── */

function Reel({ digit, locked, delay }: { digit: string; locked: boolean; delay: number }) {
  const [spin, setSpin] = useState(0);
  useEffect(() => {
    if (locked) return;
    const id = window.setInterval(() => setSpin((n) => (n + 1) % 10), 60 + delay * 10);
    return () => window.clearInterval(id);
  }, [locked, delay]);
  return (
    <span className={cn("inline-flex h-[72px] w-[44px] items-center justify-center rounded-[12px] font-display text-[48px] font-bold tabular-nums transition-colors", locked ? "bg-black text-white" : "bg-neutral-200 text-neutral-500")}>
      <motion.span key={locked ? "l" + digit : spin} initial={{ y: locked ? -20 : -10, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: locked ? 0.35 : 0.05 }}>
        {locked ? digit : spin}
      </motion.span>
    </span>
  );
}

function LiveAnalysis({ d, onDone }: { d: PotentialData; onDone: () => void }) {
  const step = useSteps(d.checks.length, 800, onDone, 1100);
  const digits = String(d.amount).split("");
  const lockedCount = Math.floor((step / d.checks.length) * digits.length);
  return (
    <Frame index={7} kicker="Analyse en cours" title="On calcule ce que tu peux encaisser…">
      <div className="rounded-[28px] border-2 border-black/10 bg-white p-5 text-center">
        <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-neutral-500">Ton potentiel par mois</p>
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {digits.map((dg, i) => (
            <Reel key={i} digit={dg} locked={i < lockedCount} delay={i} />
          ))}
          <span className="ml-1 font-display text-[40px] font-bold text-black">€</span>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-black/10">
          <motion.div className="h-full rounded-full bg-emerald-500" animate={{ width: `${(step / d.checks.length) * 100}%` }} transition={{ duration: 0.6 }} />
        </div>
      </div>
      <CheckChips checks={d.checks} step={step} />
    </Frame>
  );
}

function LiveResult({ d }: { d: PotentialData }) {
  const [rows, setRows] = useState(0);
  useEffect(() => {
    if (rows >= 6) return;
    const id = window.setTimeout(() => setRows((n) => n + 1), rows === 0 ? 900 : 650);
    return () => window.clearTimeout(id);
  }, [rows]);
  const names = ["Studio Lumen", "Atelier Nova", "Cabinet Morel", "Maison Iris", "Agence Pixel", "Café Marcel"];
  const times = [d.saleWhen, "+1 jour", "+2 jours", "+4 jours", "+5 jours", "+1 semaine"];
  return (
    <Frame index={7} footer={<BigButton onClick={d.onNext}>Lancer mon business</BigButton>}>
      <AnimatePresence>
        {rows >= 1 && (
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="mb-3 flex items-center gap-3 rounded-[20px] bg-black p-3.5 text-white shadow-[0_18px_40px_-12px_rgba(0,0,0,0.5)]"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-emerald-500">
              <Check className="size-6" strokeWidth={3} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex justify-between text-[12px] text-white/60">
                <span className="font-semibold text-white">{d.ideaTitle}</span>
                <span>{d.saleWhen}</span>
              </span>
              <span className="block text-[15px] font-semibold">Ton premier paiement : +{d.price},00 €</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="rounded-[28px] border-2 border-black/10 bg-white p-5">
        <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-neutral-500">Encaissé chaque mois (scénario)</p>
        <p className="mt-1 font-display text-[54px] font-bold leading-none tracking-[-0.04em] text-black">
          <Ticker value={d.amount} duration={2.6} />
        </p>
        <p className="mt-1 text-[14px] font-semibold text-emerald-700">
          {d.customers} clients × {d.price} € · +{Math.round(((d.amount - d.goal) / d.goal) * 100)} % vs ton objectif
        </p>
        <div className="mt-4 divide-y divide-black/5">
          {names.slice(0, rows).map((n, i) => (
            <motion.div key={n} initial={{ opacity: 0, x: -12, backgroundColor: "rgba(16,185,129,0.15)" }} animate={{ opacity: 1, x: 0, backgroundColor: "rgba(16,185,129,0)" }} transition={{ duration: 0.9 }} className="flex items-center justify-between py-2">
              <span>
                <span className="block text-[14px] font-semibold text-black">{n}</span>
                <span className="text-[12px] text-neutral-500">{times[i]}</span>
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[13px] font-bold text-emerald-700">+{d.price},00 €</span>
            </motion.div>
          ))}
        </div>
      </div>
      {DISCLAIMER}
    </Frame>
  );
}

const POTENTIAL_SHOWS = {
  "1": { Analysis: RadarAnalysis, Result: RadarResult },
  "2": { Analysis: CurveAnalysis, Result: CurveResult },
  "3": { Analysis: LiveAnalysis, Result: LiveResult },
} as const;

// The generation: a browser where the SaaS page builds itself live, and
// under it a terminal log of each step, numbered, with a progress bar.
// About 8 seconds in total, then the SaaS online.
type BuildStep = { title: string; lines: string[] };

function buildSteps(idea: Idea, price: number, goal: number, answers: Record<string, string>): BuildStep[] {
  const url = `${slug(idea.title)}.fr`;
  return [
    {
      title: "Lecture de tes réponses",
      lines: [
        `profil : ${LABELS[answers.hours] ?? "1 h par jour"}`,
        `objectif : ${goal.toLocaleString("fr-FR")} € par mois`,
        `cible : ${idea.target.replace(/^Pour /, "").replace(/\.$/, "").toLowerCase()}`,
      ],
    },
    { title: "Choix du périmètre", lines: [`${idea.features.length} fonctionnalités, le reste écarté`] },
    { title: "Structure des pages", lines: ["accueil : promesse, douleur, 3 bénéfices", "inscription · tableau de bord"] },
    { title: "Écriture des textes", lines: [`« ${idea.pitch} »`] },
    { title: "Design de la page", lines: ["couleurs, typo, mobile d'abord"] },
    { title: "Tes offres", lines: [`abonnement : ${price},00 € par mois`] },
    { title: "Branchement du paiement", lines: [`Stripe → ${answers.payments && answers.payments !== "stripe" ? LABELS[answers.payments] : "ton compte bancaire"}`] },
    { title: "Scripts vidéo", lines: ["30 vidéos TikTok et Reels"] },
    { title: "Plan marketing", lines: ["30 jours de contenu"] },
    { title: "Mise en ligne", lines: [`${url} est en ligne`] },
  ];
}

const STEP_MS = 950;

function BuildScreen({
  idea,
  price,
  goal,
  answers,
  onDone,
}: {
  idea: Idea;
  price: number;
  goal: number;
  answers: Record<string, string>;
  onDone: () => void;
}) {
  const steps = buildSteps(idea, price, goal, answers);
  const [done, setDone] = useState(0);
  useEffect(() => {
    if (done >= steps.length) {
      const id = window.setTimeout(onDone, 900);
      return () => window.clearTimeout(id);
    }
    const id = window.setTimeout(() => setDone((n) => n + 1), STEP_MS);
    return () => window.clearTimeout(id);
  }, [done, steps.length, onDone]);

  const current = Math.min(done, steps.length - 1);
  const log = steps.slice(Math.max(0, done - 2), done + 1);

  return (
    <Frame index={8}>
      <Studio idea={idea} stage={done} />
      <BuildingPage idea={idea} price={price} stage={done} />

      <div className="mt-3 rounded-[18px] border border-black/10 bg-white p-4 font-mono text-[12.5px] leading-relaxed text-neutral-700 lg:p-5 lg:text-[14px]">
        <div className="h-[118px] overflow-hidden lg:h-[132px]">
          {log.map((step, k) => {
            const n = Math.max(0, done - 2) + k;
            const active = n === done;
            return (
              <motion.div key={step.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: active ? 1 : 0.45, y: 0 }} transition={{ duration: 0.25 }}>
                <p className="font-semibold text-black">
                  {n + 1} · {step.title}
                  {!active && " ✓"}
                </p>
                {active &&
                  step.lines.map((line, i) => (
                    <motion.p
                      key={line}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 + i * 0.14, duration: 0.2 }}
                      className="truncate pl-4 text-neutral-500"
                    >
                      {line}
                    </motion.p>
                  ))}
              </motion.div>
            );
          })}
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-black/10">
          <motion.div
            className="h-full rounded-full bg-black"
            initial={false}
            animate={{ width: `${(Math.min(done + 1, steps.length) / steps.length) * 100}%` }}
            transition={{ duration: STEP_MS / 1000, ease: "linear" }}
          />
        </div>
        <p className="mt-2 flex items-center gap-2 font-semibold text-black">
          <span className="font-display text-[18px] tabular-nums">{current + 1}</span>
          <span className="text-neutral-500">/ {steps.length} · {steps[current].title}</span>
        </p>
      </div>
    </Frame>
  );
}

/**
 * Above the browser, what the AI is doing right now, in pictures: picking
 * the idea among others, drawing the logo, choosing the style. Then it
 * hands over to the site preview below.
 */
function Studio({ idea, stage }: { idea: Idea; stage: number }) {
  const phase = stage < 2 ? "idea" : stage < 4 ? "logo" : stage < 6 ? "style" : null;
  const others = IDEAS.filter((i) => i.title !== idea.title).slice(0, 2);
  const palettes = [idea.color, "#0f172a", "#f59e0b"];
  return (
    <AnimatePresence>
      {phase && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="mb-3 overflow-hidden rounded-[20px] border border-black/10 bg-white text-left"
        >
          <motion.div key={phase} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="h-[124px] p-4">
            <p className="flex items-center gap-2 text-[14px] font-semibold text-black">
              <Loader2 className="size-4 animate-spin text-neutral-400" />
              {phase === "idea" ? "Recherche de ton idée" : phase === "logo" ? "Création de ton logo" : "Choix du style"}
            </p>

            {phase === "idea" && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[others[0], idea, others[1]].map((it, i) => (
                  <motion.div
                    key={it.title}
                    animate={stage >= 1 ? (i === 1 ? { scale: 1.06, opacity: 1 } : { scale: 0.94, opacity: 0.35 }) : { y: [0, -4, 0] }}
                    transition={stage >= 1 ? { duration: 0.35 } : { duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
                    className="rounded-[14px] border-2 p-2.5"
                    style={{ borderColor: i === 1 && stage >= 1 ? it.color : "rgba(0,0,0,0.08)" }}
                  >
                    <span className="block size-5 rounded-md" style={{ background: it.color }} />
                    <p className="mt-1.5 truncate text-[12px] font-bold text-black">{it.title}</p>
                    <p className="text-[11px] text-neutral-500">{it.price} €/mois</p>
                  </motion.div>
                ))}
              </div>
            )}

            {phase === "logo" && (
              <div className="mt-3 flex items-center gap-4">
                <svg viewBox="0 0 64 64" className="size-16">
                  <motion.rect x="4" y="4" width="56" height="56" rx="16" fill="none" stroke={idea.color} strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9 }} />
                  <motion.text x="32" y="42" textAnchor="middle" fontSize="28" fontWeight="800" fill={idea.color} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
                    {idea.title[0]}
                  </motion.text>
                </svg>
                <ul className="space-y-1 text-[13px] text-neutral-600">
                  <li className="flex items-center gap-1.5">
                    <Check className="size-3.5 text-emerald-600" /> croquis
                  </li>
                  <li className={cn("flex items-center gap-1.5", stage < 3 && "opacity-30")}>
                    <Check className="size-3.5 text-emerald-600" /> tracé au propre
                  </li>
                  <li className={cn("flex items-center gap-1.5", stage < 3 && "opacity-30")}>
                    <Check className="size-3.5 text-emerald-600" /> logo validé
                  </li>
                </ul>
              </div>
            )}

            {phase === "style" && (
              <div className="mt-3 flex gap-2">
                {palettes.map((c, i) => (
                  <motion.div
                    key={c}
                    animate={stage >= 5 ? (i === 0 ? { scale: 1.05, opacity: 1 } : { scale: 0.95, opacity: 0.35 }) : {}}
                    className="flex-1 rounded-[14px] border-2 p-2"
                    style={{ borderColor: i === 0 && stage >= 5 ? c : "rgba(0,0,0,0.08)" }}
                  >
                    <div className="flex gap-1">
                      <span className="h-6 flex-1 rounded-md" style={{ background: c }} />
                      <span className="h-6 w-4 rounded-md bg-neutral-200" />
                    </div>
                    <p className="mt-1.5 text-[11px] font-semibold text-neutral-500">{i === 0 ? "Moderne" : i === 1 ? "Sombre" : "Chaleureux"}</p>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The SaaS page in a browser, filling in as the steps go (skeleton, then real). */
function BuildingPage({ idea, price, stage }: { idea: Idea; price: number; stage: number }) {
  const url = `${slug(idea.title)}.fr`;
  const [typed, setTyped] = useState(0);
  useEffect(() => {
    if (typed >= url.length) return;
    const id = window.setTimeout(() => setTyped((n) => n + 1), 45);
    return () => window.clearTimeout(id);
  }, [typed, url.length]);

  const show = (from: number) => stage >= from;
  const color = show(5) ? idea.color : "#d4d4d4";
  const fade = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, ease: EASE } };
  const bar = (w: string) => <span className="block h-2.5 rounded-full bg-neutral-200" style={{ width: w }} />;

  return (
    <div className="overflow-hidden rounded-[18px] border border-black/10 bg-white shadow-[0_24px_60px_-30px_rgba(0,0,0,0.45)]">
      <div className="flex items-center gap-2 bg-[#1c1c1e] px-3 py-2.5">
        <span className="flex gap-1">
          <span className="size-2 rounded-full bg-white/60" />
          <span className="size-2 rounded-full bg-white/60" />
          <span className="size-2 rounded-full bg-white/60" />
        </span>
        <span className="flex h-6 flex-1 items-center gap-1 rounded-full bg-white/90 px-3 font-mono text-[12px] text-neutral-700">
          {show(10) && <span className="text-[#16a34a]">🔒</span>}
          {url.slice(0, typed)}
          {typed < url.length && <span className="h-3 w-px animate-pulse bg-black" />}
        </span>
      </div>

      <div className="relative h-[290px] p-4 lg:h-[320px] lg:p-6">
        {show(3) && (
          <motion.div {...fade} className="flex items-center justify-between">
            <span className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-1.5 w-5 rounded-full bg-neutral-300" />
              ))}
            </span>
            <motion.span className="h-5 w-14 rounded-full" animate={{ background: color }} />
          </motion.div>
        )}

        {show(3) && (
          <motion.div {...fade} className="mt-4">
            {show(4) ? (
              <>
                <p className="font-display text-[24px] font-bold leading-none tracking-[-0.03em] text-black lg:text-[30px]">{idea.title}</p>
                <p className="mt-1.5 text-[13px] leading-snug text-neutral-600 lg:text-[15px]">{idea.pitch}</p>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                {bar("55%")}
                {bar("80%")}
              </div>
            )}
          </motion.div>
        )}

        {show(4) && (
          <motion.div {...fade} className="mt-3 flex gap-2">
            <motion.span className="rounded-full px-4 py-2 text-[12px] font-bold text-white" animate={{ background: show(5) ? idea.color : "#a3a3a3" }}>
              Commencer
            </motion.span>
            <span className="rounded-full border border-black/15 px-4 py-2 text-[12px] font-bold text-black">En savoir plus</span>
          </motion.div>
        )}

        {show(5) && (
          <motion.div {...fade} className="mt-4 grid grid-cols-[1.4fr_1fr] gap-2.5">
            <div className="flex flex-col gap-2 rounded-[12px] border border-black/10 p-3">
              {idea.features.map((f, i) => (
                <motion.span key={f} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.12 }} className="flex items-center gap-1.5 text-[11px] font-medium text-black">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: idea.color }} />
                  <span className="truncate">{f}</span>
                </motion.span>
              ))}
            </div>
            <div className="flex flex-col justify-between rounded-[12px] border border-black/10 p-3">
              {show(6) ? (
                <motion.p {...fade} className="whitespace-nowrap font-display text-[17px] font-bold leading-none text-black">
                  {price},00 €<span className="block text-[11px] font-medium text-neutral-500">par mois</span>
                </motion.p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {bar("70%")}
                  {bar("40%")}
                </div>
              )}
              {show(7) ? (
                <motion.span {...fade} className="mt-2 rounded-full py-1.5 text-center text-[11px] font-bold text-white" style={{ background: idea.color }}>
                  Payer
                </motion.span>
              ) : (
                <span className="mt-2 h-6 rounded-full bg-neutral-200" />
              )}
            </div>
          </motion.div>
        )}

        {!show(3) && (
          <div className="flex h-full items-center justify-center">
            <motion.span className="size-8 rounded-full border-2 border-neutral-200 border-t-black" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }} />
          </div>
        )}

        {show(10) && (
          <motion.span
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 18 }}
            className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-[#16a34a] px-3 py-1.5 text-[12px] font-bold text-white shadow-[0_8px_24px_-6px_rgba(22,163,74,0.7)]"
          >
            <Check className="size-3.5" strokeWidth={3.5} /> En ligne
          </motion.span>
        )}
      </div>
    </div>
  );
}

function LiveScreen({ idea, price, onReplay }: { idea: Idea; price: number; onReplay: () => void }) {
  const url = `${slug(idea.title)}.fr`;
  // The real site, full width: the person scrolls through it like a visitor,
  // and "Rejouer" waits at the very bottom.
  useEffect(() => {
    document.getElementById("simulation-scroll")?.scrollTo({ top: 0 });
  }, []);
  return (
    <div className="bg-white">
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-black px-4 py-2.5 text-white sm:px-6">
        <span className="flex min-w-0 items-center gap-2 text-[13px] sm:text-[14px]">
          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#22c55e]">
            <Check className="size-3" strokeWidth={3.5} />
          </span>
          <span className="truncate">
            <b>{idea.title}</b> est en ligne · <span className="text-white/60">🔒 {url}</span>
          </span>
        </span>
        <span className="shrink-0 font-display text-[13px] font-bold tracking-[-0.02em] text-white/70">SaaSFounder.eu</span>
      </div>
      <SaasLanding id={idea.title} price={price} url={url} />
      <div className="bg-[#f2f2ef] px-5 py-14 text-center">
        <p className="font-display text-[22px] font-bold tracking-[-0.03em] text-black sm:text-[28px]">Ce site a été généré en 8 secondes.</p>
        <button
          type="button"
          onClick={onReplay}
          className="mx-auto mt-6 flex h-14 w-full max-w-sm items-center justify-center gap-2 rounded-[16px] bg-black text-[18px] font-bold text-white"
        >
          <RotateCcw className="size-5" /> Rejouer
        </button>
      </div>
    </div>
  );
}

/* ───────────────────────── flow ───────────────────────── */

export function Simulation() {
  const [ideaIndex, setIdeaIndex] = useState(0);
  const [step, setStep] = useState<StepId>("intro");
  const [goal, setGoal] = useState(5000);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const idea = IDEAS[ideaIndex];
  const price = Number(answers.price) || idea.price;

  const go = (id: StepId) => {
    setStep(id);
    document.getElementById("simulation-scroll")?.scrollTo({ top: 0 });
  };
  const next = () => go(STEPS[STEPS.indexOf(step) + 1]);
  const back = () => go(STEPS[Math.max(0, STEPS.indexOf(step) - 1)]);
  const pick = (key: string) => (id: string) => {
    setAnswers((a) => ({ ...a, [key]: id }));
    window.setTimeout(next, 350);
  };
  const replay = () => {
    setAnswers({});
    setGoal(5000);
    setIdeaIndex((i) => (i + 1) % IDEAS.length);
    go("intro");
  };

  let screen: React.ReactNode;
  switch (step) {
    case "intro":
      screen = (
        <Frame
          kicker="Simulation (non filmée)"
          title="Choisis le SaaS à générer."
          subtitle="Rien n'est enregistré : aucun compte, aucun paiement. Lance, puis filme."
          footer={<BigButton onClick={next}>Commencer</BigButton>}
        >
          <div className="grid gap-2.5 lg:grid-cols-3 lg:gap-4">
            {IDEAS.map((option, i) => (
              <button
                key={option.title}
                type="button"
                onClick={() => setIdeaIndex(i)}
                className={cn("rounded-[18px] border-2 bg-white px-4 py-3 text-left lg:px-5 lg:py-4", i === ideaIndex ? "border-black" : "border-black/10")}
              >
                <span className="block text-[18px] font-bold text-black lg:text-[20px]">{option.title}</span>
                <span className="block text-[15px] leading-snug text-neutral-600 lg:text-[16px]">{option.pitch}</span>
              </button>
            ))}
          </div>
        </Frame>
      );
      break;
    case "goal":
      screen = <GoalScreen goal={goal} setGoal={setGoal} price={price} onNext={next} />;
      break;
    case "deadline":
      screen = (
        <Frame index={2} onBack={back} kicker="Ta première vente" title="En combien de temps tu veux ta première vente ?" subtitle="On adapte ton plan à ce rythme.">
          <Choices options={DEADLINES} value={answers.deadline} onPick={pick("deadline")} />
        </Frame>
      );
      break;
    case "price":
      screen = (
        <Frame index={3} onBack={back} kicker="Ton prix" title="Quel prix tu veux facturer à tes clients ?" subtitle="Ce que chaque client te paie, chaque mois.">
          <Choices options={PRICES} value={answers.price} onPick={pick("price")} />
        </Frame>
      );
      break;
    case "payments":
      screen = (
        <Frame index={4} onBack={back} kicker="Tes paiements" title="Sur quoi tu veux recevoir tes paiements ?" subtitle="L'argent de tes clients arrive directement ici.">
          <Choices options={PAYMENTS} value={answers.payments} onPick={pick("payments")} />
        </Frame>
      );
      break;
    case "hours":
      screen = (
        <Frame index={5} onBack={back} kicker="Ton temps" title="Combien de temps tu veux y consacrer ?" subtitle="Ton plan s'adapte à ton emploi du temps.">
          <Choices options={HOURS} value={answers.hours} onPick={pick("hours")} />
        </Frame>
      );
      break;
    case "doneForYou":
      screen = (
        <Frame index={6} onBack={back} kicker="Ton business" title="Tu veux qu'on le fasse à ta place ?" subtitle="Tu gardes la main sur tout, on t'évite le travail technique.">
          <Choices options={YES_NO} value={answers.doneForYou} onPick={pick("doneForYou")} />
        </Frame>
      );
      break;
    case "potential":
      screen = <PotentialScreen goal={goal} price={price} idea={idea} answers={answers} onNext={next} />;
      break;
    case "build":
      screen = <BuildScreen idea={idea} price={price} goal={goal} answers={answers} onDone={next} />;
      break;
    case "live":
      screen = <LiveScreen idea={idea} price={price} onReplay={replay} />;
      break;
  }

  return (
    <div id="simulation-scroll" className="fixed inset-0 z-[250] overflow-y-auto bg-[#f2f2ef] font-body text-black">
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.28, ease: EASE }}
          className="min-h-full"
        >
          {screen}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
