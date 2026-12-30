"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { preconnect } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CreditCard, Loader2, ShieldCheck, Smartphone, Wallet, X } from "lucide-react";
import { GoButton } from "@/components/onboarding/go-button";
import { StepTitle } from "@/components/onboarding/step-shell";
import { ReviewList } from "@/components/onboarding/testimonials";
import {
  DEFAULT_PLAN,
  EXIT_OFFER_CENTS,
  PLAN_TIERS,
  UNLOCKS,
  availability,
  euros,
  isPlanId,
  isUpgrade,
  planFor,
  type Plan,
  type PlanId,
  type PriceTier,
} from "@/lib/stripe/plans";
import { startOffer, syncOffer, useNow, useOfferDeadline } from "@/lib/offer";
import { checkoutExtras, setChoice, useChoice } from "@/lib/checkout-choices";
import { useMember, type Member } from "@/lib/member";
import { whatsappLink } from "@/lib/legal";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { InAppBrowserHint } from "@/components/pricing/in-app-browser-hint";
import { InAppCheckout, inAppCheckoutReady } from "@/components/pricing/in-app-checkout";
import { track } from "@/lib/analytics/track";

const EXIT_SEEN_KEY = "sf_exit_offer_seen";
// Set in this tab just before Stripe opens: still there on return, they left without paying.
const LEFT_FOR_STRIPE_KEY = "sf_left_for_stripe";
// Shown first, at the same price whatever the countdown says.
const WEEKLY = planFor("weekly");

function formatCountdown(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

async function signedIn() {
  // Read locally from the session cookie: no round trip just to learn the
  // visitor isn't signed in. The server re-checks the session anyway.
  const supabase = createClient();
  const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
  return !!data.session;
}

async function syncIfSignedIn(start: boolean) {
  if (await signedIn()) await syncOffer(start);
}

// Back from Stripe without paying (the cancel URL adds ?paiement=annule).
const noSubscribe = () => () => {};
function useCancelledPayment() {
  return useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(window.location.search).get("paiement") === "annule",
    () => false
  );
}

/** Apple Pay set up on this device, in a browser that offers it. */
function useApplePay() {
  return useSyncExternalStore(
    noSubscribe,
    () => {
      try {
        const session = (window as { ApplePaySession?: { canMakePayments(): boolean } }).ApplePaySession;
        return Boolean(session?.canMakePayments());
      } catch {
        return false;
      }
    },
    () => false
  );
}

function OfferBanner({ remaining }: { remaining: number }) {
  if (remaining <= 0) {
    return (
      <div className="rounded-[12px] border border-white/[0.13] px-4 py-3 font-body text-[14px] text-ink-muted">Réduction expirée — tarif normal appliqué</div>
    );
  }
  const lastMinute = remaining <= 60_000;
  return (
    <div className="flex items-center gap-3 rounded-[12px] border border-accent bg-accent/[0.09] px-4 py-3">
      <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 font-display text-[13px] font-bold leading-none text-[#0a0a0d]">
        −{discount(PLAN_TIERS.launch.find((p) => p.id === DEFAULT_PLAN)!)} %
      </span>
      <span className="flex-1 font-body text-[14px] leading-snug text-ink">Ta réduction est réservée</span>
      <span
        role="timer"
        aria-label="Temps restant avant la fin de la réduction"
        className={cn("font-mono text-[17px] tabular-nums", lastMinute ? "text-red-400" : "text-accent")}
      >
        {formatCountdown(remaining)}
      </span>
    </div>
  );
}

/** What the welcome price takes off the standard one, in %. */
function discount(plan: Plan) {
  return Math.round((1 - plan.launchCents / plan.standardCents) * 100);
}

// Back from Stripe without paying: one tap on what stopped them, and the
// answer to that very thing (counted as checkout_abandon_reason).
const ABANDON_REASONS = [
  { id: "no-card", label: "Je n'ai pas de carte bancaire" },
  { id: "bank", label: "Ma banque m'a bloqué ou demandé de valider" },
  { id: "price", label: "C'est trop cher pour moi" },
  { id: "trust", label: "Je ne suis pas sûr que ça marche" },
  { id: "looking", label: "Je voulais juste voir le prix" },
] as const;

function AbandonReason({
  disabled,
  retryLabel,
  monthlyLabel,
  onRetry,
  onMonthly,
  question,
}: {
  disabled: boolean;
  retryLabel: React.ReactNode;
  monthlyLabel: React.ReactNode;
  onRetry: () => void;
  onMonthly: () => void;
  question: string | null;
}) {
  const [reason, setReason] = useState<(typeof ABANDON_REASONS)[number]["id"] | null>(null);
  const retry = (
    <GoButton className="mt-3 px-5 py-3 text-[14px]" disabled={disabled} onClick={onRetry}>
      {retryLabel}
    </GoButton>
  );
  const monthly = (
    <GoButton className="mt-3 px-5 py-3 text-[14px]" disabled={disabled} onClick={onMonthly}>
      {monthlyLabel}
    </GoButton>
  );
  const answers: Record<string, React.ReactNode> = {
    "no-card": (
      <>
        <p>
          Pas besoin de carte : tu peux payer avec <span className="font-semibold text-ink">PayPal</span>, Apple Pay ou Google Pay,
          sur la même page de paiement. Si tu es mineur, demande à un parent de payer avec toi : il valide sur son téléphone.
        </p>
        <div className="flex flex-wrap gap-2">{retry}</div>
      </>
    ),
    bank: (
      <>
        <p>
          C&apos;est la sécurité de ta banque, ta carte n&apos;est pas refusée. Réessaie et, dès que tu cliques sur payer,
          <span className="font-semibold text-ink"> ouvre l&apos;appli de ta banque pour valider</span> (ou tape le code reçu par SMS).
          Ne ferme pas la page pendant ce temps. Sinon, passe par PayPal.
        </p>
        {retry}
      </>
    ),
    price: (
      <>
        <p>
          Commence petit : la formule <span className="font-semibold text-ink">1 semaine à 10 €</span>. Ton idée et le
          prompt qui écrit ton site, et tu résilies en un clic depuis ton espace si ça ne te convient pas.
        </p>
        {monthly}
      </>
    ),
    trust: (
      <>
        <p>
          Normal de se poser la question. Si tu appliques la méthode 48 h sans faire de vente, tu es remboursé en entier (
          <Link href="/remboursement" className="underline underline-offset-2 hover:text-ink">
            conditions
          </Link>
          ).
          {question && (
            <>
              {" "}
              Une question avant ?{" "}
              <a href={question} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
                Écris-nous sur WhatsApp
              </a>
              , on répond vite.
            </>
          )}
        </p>
        {retry}
      </>
    ),
    looking: (
      <>
        <p>Aucun souci. Ton accès s&apos;ouvre dès le paiement validé : ton idée et ton plan t&apos;attendent dans ton espace.</p>
        <div className="flex flex-wrap gap-2">
          {retry}
        </div>
      </>
    ),
  };
  return (
    <div className="rounded-xl border border-ink/12 bg-ink/[0.03] p-4">
      <p className="font-body text-[14px] font-medium text-ink">Ton paiement n&apos;est pas allé au bout. Aucun montant n&apos;a été prélevé.</p>
      {reason === null ? (
        <>
          <p className="mt-1 font-body text-[13px] text-ink-muted">Qu&apos;est-ce qui t&apos;a bloqué ? On a sûrement une solution.</p>
          <div className="mt-3 flex flex-col gap-2">
            {ABANDON_REASONS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setReason(r.id);
                  track("checkout_abandon_reason", { reason: r.id });
                }}
                className="rounded-[10px] border border-ink/12 px-3.5 py-2.5 text-left font-body text-[14px] text-ink transition-colors hover:border-accent/50"
              >
                {r.label}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="mt-2 font-body text-[13.5px] leading-relaxed text-ink-muted">{answers[reason]}</div>
      )}
    </div>
  );
}

function Guarantee() {
  return (
    <div className="flex items-center gap-4 rounded-[12px] border-[1.5px] border-success bg-success/[0.07] px-[22px] py-5">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-success bg-success/[0.12] text-success">
        <ShieldCheck className="size-6" strokeWidth={1.8} />
      </span>
      <div>
        <p className="font-display text-[17px] font-bold leading-snug tracking-[-0.015em] text-success">Pas de résultat ? On te rembourse intégralement.</p>
        <span className="mt-2 inline-block rounded-full bg-success px-2.5 py-1 font-display text-[12px] font-bold leading-none text-[#0a0a0d]">Garantie 48 h</span>
        <p className="mt-2 font-body text-[14px] leading-[1.55] text-ink-muted">
          Tu appliques la méthode pendant 48 h, tu ne fais aucune vente&nbsp;: on te rembourse la totalité.{" "}
          <Link href="/remboursement" className="text-ink-faint underline underline-offset-2 hover:text-ink">
            Sous conditions
          </Link>
        </p>
      </div>
    </div>
  );
}

/** What a member sees instead of an invitation to pay again. */
function MemberNotice({ member, upgrades }: { member: Member; upgrades: boolean }) {
  return (
    <div className="rounded-[14px] border-[1.5px] border-success bg-success/[0.07] p-6">
      <p className="font-display text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">Tu es déjà membre{isPlanId(member.plan) ? `, formule ${planFor(member.plan).label.toLowerCase().replace(" ", "\u00a0")}` : ""}.</p>
      <p className="mt-2 font-body text-[15px] leading-[1.55] text-ink-muted">
        Ton paiement est bien passé, tu n&apos;as rien à repayer.
        {upgrades ? " Si tu veux débloquer plus de choses, les formules au-dessus de la tienne sont plus bas." : ""}
      </p>
      <a
        href="/espace"
        className="mt-5 inline-flex items-center justify-center gap-2.5 rounded-[10px] bg-white px-7 py-4 font-body text-[16px] font-semibold leading-none text-[#0a0a0d]"
      >
        Ouvrir mon espace <span aria-hidden>→</span>
      </a>
    </div>
  );
}

/** One plan: badge, crossed price, what's in it, and the price per day. */
function PlanCard({ plan, active, running, onSelect }: { plan: Plan; active: boolean; running: boolean; onSelect: () => void }) {
  const off = running && plan.nextPrice ? discount(plan) : 0;
  const pink = plan.recommended;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onSelect}
      className={cn(
        "relative flex items-center gap-3.5 rounded-[14px] border bg-gradient-to-b from-[#15161b] to-[#0f1013] px-[18px] py-5 text-left transition-[border-color,box-shadow] sm:px-[22px]",
        pink && "mt-2.5",
        active
          ? pink
            ? "border-[#f49fd6] shadow-[0_0_0_1px_#f49fd6,0_18px_50px_-24px_rgba(244,159,214,0.6)]"
            : "border-accent shadow-[0_0_0_1px_var(--color-accent)]"
          : pink
            ? "border-[#f49fd6]/60"
            : "border-white/[0.13] hover:border-white/25"
      )}
    >
      {plan.recommended && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#f49fd6] px-3 py-1.5 font-body text-[11px] font-bold uppercase leading-none tracking-[0.08em] text-[#0a0a0d]">
          Le plus choisi
        </span>
      )}
      <span
        aria-hidden
        className={cn(
          "flex size-[22px] shrink-0 items-center justify-center rounded-full border",
          active ? (pink ? "border-[#f49fd6] bg-[#f49fd6]" : "border-accent bg-accent") : "border-white/25"
        )}
      >
        {active && <Check className="size-3 text-[#0a0a0d]" strokeWidth={3.5} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-body text-[18px] font-bold leading-tight text-ink">
          {plan.label}
          {off > 0 && <em className="rounded-[5px] bg-success px-[7px] py-[3px] text-[11.5px] font-bold not-italic leading-none text-[#0a0a0d]">−{off} %</em>}
        </span>
        <span className="mt-1.5 block font-body text-[14.5px] leading-snug text-ink">
          {off > 0 && <s className="text-ink-faint">{plan.nextPrice}</s>} {plan.price} <span className="text-[13px] text-ink-muted">{plan.period}</span>
        </span>
        <span
          className={cn(
            "mt-2 inline-block rounded-[12px] border px-2.5 py-1 font-body text-[11px] leading-[1.35]",
            plan.id === "quarterly" || plan.id === "lifetime" ? "border-[#f49fd6]/45 bg-[#f49fd6]/[0.09] text-[#f7bfe3]" : "border-white/[0.13] text-ink-muted"
          )}
        >
          {plan.summary}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <strong className="block font-display text-[19px] font-bold leading-tight tracking-[-0.02em] text-ink">{plan.perDay ?? "À vie"}</strong>
        <em className="mt-1 block font-body text-[11.5px] not-italic text-ink-faint">{plan.perDay ? "/ jour" : "sans renouvellement"}</em>
      </span>
    </button>
  );
}

/** "Continuer", in its pink and blue outline. */
function PayButton({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="flex w-full items-center justify-center rounded-full bg-gradient-to-r from-[#f49fd6] via-[#b9a5f5] to-[#7fb2ff] p-[2px] transition-transform active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60"
      {...props}
    >
      <span className="flex w-full items-center justify-center rounded-full bg-[#0a0a0d] px-6 py-[15px] font-body text-[16px] font-semibold leading-tight text-white">{children}</span>
    </button>
  );
}

function SecurePayment({ applePay }: { applePay: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="flex items-center gap-1.5 font-body text-[13px] font-semibold text-success">
        <ShieldCheck className="size-4" /> Paiement sécurisé, encaissé par Stripe
      </p>
      {applePay && (
        <p className="w-full rounded-[12px] border border-white/[0.13] px-4 py-3 text-center font-body text-[14px] text-ink">
          Paie avec Apple Pay, sans sortir ta carte.
        </p>
      )}
      <ul className="flex flex-wrap justify-center gap-2.5">
        {[
          { label: "Carte bancaire", icon: CreditCard },
          { label: "Apple Pay", icon: Smartphone },
          { label: "Google Pay", icon: Smartphone },
          { label: "PayPal", icon: Wallet },
        ].map(({ label, icon: Icon }) => (
          <li key={label} className="flex items-center gap-1.5 rounded-[7px] border border-white/[0.09] px-[11px] py-1.5 font-body text-[11.5px] font-semibold text-ink-faint">
            <Icon className="size-3.5" />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function SalesTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 font-display text-[20px] font-bold tracking-[-0.02em] text-ink">{children}</h2>;
}

function ConsentBoxes() {
  const reminder = useChoice("reminder");
  return (
    <div className="flex flex-col gap-3">
      <p id="consent-terms" className="font-body text-[13px] leading-relaxed text-ink-muted">
        En cliquant sur une formule, tu confirmes avoir 16 ans ou plus, tu acceptes les{" "}
        <Link href="/conditions" className="underline underline-offset-2 hover:text-ink">
          CGV
        </Link>{" "}
        et tu demandes l&apos;accès immédiat à ton espace : tu renonces au délai de rétractation de 14 jours.
      </p>
      <label className="flex cursor-pointer items-start gap-2.5 font-body text-[13px] leading-relaxed text-ink-faint">
        <input
          type="checkbox"
          checked={reminder}
          onChange={(e) => setChoice("reminder", e.target.checked)}
          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[var(--color-accent)]"
        />
        <span>Si je ne termine pas mon paiement, envoie-moi un rappel par email (un seul).</span>
      </label>
    </div>
  );
}

const FAQ = [
  {
    q: "Je ne sais pas coder, ça peut marcher ?",
    a: "Oui. Le prompt est écrit pour que Claude fasse le code et t'explique chaque étape. Ce qu'il te faut, c'est savoir quoi demander : c'est précisément ce qu'on te donne.",
  },
  {
    q: "En quoi c'est différent d'une liste d'idées trouvée en ligne ?",
    a: "Une liste ne connaît ni ton temps, ni ton niveau, ni ce que tu refuses de faire. Ici, ton idée est choisie d'après tes réponses, et on te dit pourquoi elle te correspond.",
  },
  {
    q: "Combien de temps avant de voir quelque chose ?",
    a: "Ton espace s'ouvre tout de suite après le paiement, et tu peux créer ton site dans la foulée. Les premières ventes, elles, dépendent de ce que tu publies : le plan de 30 jours (dès la formule 1 mois) te dit quoi faire, étape par étape.",
  },
  {
    q: "Comment je suis sûr d'avoir des résultats ?",
    a: "Personne ne peut te garantir des ventes. Par contre, si la méthode ne marche pas pour toi, c'est nous qui payons : publie au moins 3 vidéos par jour pendant les deux jours qui suivent ton achat, et si aucune vente n'arrive, écris-nous dans les 48 heures. On te rembourse ton premier paiement en entier.",
  },
  {
    q: "Je peux arrêter quand je veux ?",
    a: "Oui. Les formules 1 semaine, 1 mois et 3 mois se résilient en un clic depuis ton espace, sans avoir à écrire à qui que ce soit : tu gardes l'accès jusqu'à la fin de la période payée. La formule À vie est un paiement unique, sans renouvellement.",
  },
];

/**
 * The pricing page: the weekly plan, and three plans at their welcome price for 10 minutes from
 * the first time it's seen, then the standard price (enforced by checkout).
 * Someone about to leave gets the lifetime plan for less, once; someone back
 * from an unfinished payment is asked what stopped them (AbandonReason).
 * `startsCountdown={false}` shows the countdown only if it's already running
 * (the landing page: the questionnaire that follows takes longer than that).
 */
export function PricingCards({ startsCountdown = true, title = "Choisis ton plan." }: { startsCountdown?: boolean; title?: string }) {
  // Open the connection to Stripe Checkout ahead of the click.
  preconnect("https://checkout.stripe.com");
  const router = useRouter();
  const [selected, setSelected] = useState<PlanId>(DEFAULT_PLAN);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  // The "dernière étape" screen between the plan click and Stripe.
  const [ctaVisible, setCtaVisible] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const reminder = useChoice("reminder");
  const cancelledFromStripe = useCancelledPayment();
  const applePay = useApplePay();
  // Someone who has paid is never invited to pay again: only the plans above theirs.
  const member = useMember();
  const isMember = member.status === "member" && !member.admin;
  // Stripe open inside the app (client secret), and whether they closed it.
  const [inApp, setInApp] = useState<string | null>(null);
  const [closedInApp, setClosedInApp] = useState(false);
  // Only once we know they have no access: Stripe may have taken the payment.
  const cancelled = member.status === "none" && (cancelledFromStripe || closedInApp);

  const deadline = useOfferDeadline();
  const now = useNow();
  const remaining = deadline !== null && now !== null ? deadline - now : null;
  const running = remaining !== null && remaining > 0;
  const expired = remaining !== null && remaining <= 0;
  const tier: PriceTier = expired ? "standard" : "launch";
  const plans = [WEEKLY, ...PLAN_TIERS[tier]].filter((p) => !isMember || isUpgrade(member.plan, p.id));
  const current = plans.find((p) => p.id === selected) ?? plans.find((p) => p.recommended) ?? plans[0] ?? WEEKLY;
  const lifetime = planFor("lifetime", tier);
  const question = whatsappLink("Salut, j'ai une question sur SaaSFounder :");

  // Back from Stripe with the browser's back button: no ?paiement=annule in the
  // URL, and phones often restore the page as it was left, buttons disabled.
  useEffect(() => {
    const back = () => {
      try {
        if (!window.sessionStorage.getItem(LEFT_FOR_STRIPE_KEY)) return;
        window.sessionStorage.removeItem(LEFT_FOR_STRIPE_KEY);
      } catch {
        return;
      }
      setClosedInApp(true);
    };
    const onShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setLoading(null);
      back();
    };
    // Reloaded rather than restored: only on a real "back", so someone who
    // paid and opens this page later isn't told their payment failed.
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const id = window.setTimeout(() => nav?.type === "back_forward" && back(), 0);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);

  // Signed in: the account's deadline is the one checkout enforces.
  useEffect(() => {
    syncIfSignedIn(false);
  }, []);

  // A link can preselect a plan (/tarifs?plan=monthly), e.g. in a reminder email.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("plan");
    const found = [WEEKLY, ...PLAN_TIERS.launch].find((p) => p.id === wanted);
    if (!found) return;
    const id = window.setTimeout(() => setSelected(found.id), 0);
    return () => window.clearTimeout(id);
  }, []);

  // "Voit les prix" in the admin funnel: the page actually came on screen.
  // That's also when the countdown starts.
  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          track("pricing_viewed");
          if (startsCountdown && startOffer()) {
            track("offer_started");
            syncIfSignedIn(true);
          }
          observer.disconnect();
        }
      },
      // A fixed height, not a share of the page: on a phone it is several
      // screens tall and a share of it may never fit.
      { rootMargin: "0px 0px -120px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [startsCountdown]);

  // The sticky bar shows while the main button is off screen.
  useEffect(() => {
    const node = ctaRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => setCtaVisible(entries.some((e) => e.isIntersecting)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Counted when it runs out on screen, not on every later visit.
  const sawRunning = useRef(false);
  useEffect(() => {
    if (running) sawRunning.current = true;
    else if (expired && sawRunning.current) {
      sawRunning.current = false;
      track("offer_expired");
    }
  }, [running, expired]);

  // About to leave (the pointer heads for the tab bar): the lifetime offer, once.
  useEffect(() => {
    if (!startsCountdown || member.status !== "none") return;
    const onOut = (event: MouseEvent) => {
      if (event.relatedTarget || event.clientY > 0) return;
      try {
        if (window.localStorage.getItem(EXIT_SEEN_KEY)) return;
        window.localStorage.setItem(EXIT_SEEN_KEY, "1");
      } catch {
        return;
      }
      track("exit_offer_shown");
      setExitOpen(true);
    };
    document.addEventListener("mouseout", onOut);
    return () => document.removeEventListener("mouseout", onOut);
  }, [startsCountdown, member.status]);

  useEffect(() => {
    if (cancelled) track("abandon_reasons_shown");
  }, [cancelled]);

  async function choose(planId: PlanId, offer?: "exit") {
    if (loading) return;
    setError(null);
    const key = offer ? `${planId}:${offer}` : planId;
    setLoading(key);
    const toSignup = () => router.push(`/inscription?plan=${planId}${offer ? `&offer=${offer}` : ""}`);

    const isSignedIn = await signedIn();
    track("checkout_clicked", { plan: planId, signed_in: isSignedIn, tier: offer ?? tier, reminder });
    if (offer) track("exit_offer_chosen");
    if (!isSignedIn) {
      toSignup();
      return;
    }
    // Signed in: straight to Stripe.
    setExitOpen(false);
    await pay(planId, offer, key);
  }

  /** From the last screen: open Stripe Checkout (retried once if the network hiccups). */
  async function pay(planId: PlanId, offer?: "exit", key = "pay") {
    setError(null);
    setLoading(key);
    track("last_step_pay", { plan: planId, tier: offer ?? tier });
    const toSignup = () => router.push(`/inscription?plan=${planId}${offer ? `&offer=${offer}` : ""}`);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ planId, offer, embedded: inAppCheckoutReady, ...checkoutExtras() }),
        });
        if (res.status === 401) {
          toSignup();
          return;
        }
        const result = await res.json();
        // Already paid: the server refuses a second payment and opens their space.
        if (res.status === 409 && result.url) {
          window.location.assign(result.url);
          return;
        }
        if (inAppCheckoutReady && result.clientSecret) {
          setInApp(result.clientSecret);
          setLoading(null);
          return;
        }
        if (result.url) {
          // Keep the button busy while Stripe loads.
          try {
            window.sessionStorage.setItem(LEFT_FOR_STRIPE_KEY, "1");
          } catch {
            // Storage blocked: they just won't be asked what stopped them.
          }
          window.location.assign(result.url);
          return;
        }
      } catch {
        // Network hiccup: one more try below.
      }
    }
    setError("Le paiement n'a pas pu s'ouvrir. Réessaie dans un instant, ou écris-nous sur WhatsApp.");
    setLoading(null);
  }

  const busy = (key: string) => loading === key;
  const redirecting = (
    <span className="flex items-center gap-2">
      <Loader2 className="size-4 animate-spin" /> Redirection vers le paiement...
    </span>
  );

  const canBuy = plans.length > 0;
  const grid = (
    <div role="radiogroup" aria-label="Formules" className="flex flex-col gap-3">
      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          active={plan.id === current.id}
          running={!expired}
          onSelect={() => {
            setSelected(plan.id);
            track("plan_selected", { plan: plan.id });
          }}
        />
      ))}
    </div>
  );
  const payButton = (
    <PayButton disabled={loading !== null || member.status === "checking"} onClick={() => choose(current.id)}>
      {busy(current.id) ? redirecting : "Continuer"}
    </PayButton>
  );

  return (
    <div ref={rootRef} className="mx-auto w-full max-w-[640px] lg:max-w-none">
      <InAppBrowserHint />
      {/* Phone: one column. Computer: the plans on the left, everything about them on the right. */}
      <div className="lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-start lg:gap-16">
        <div className="flex flex-col gap-[18px]">
          {isMember && <MemberNotice member={member} upgrades={canBuy} />}
          {canBuy && (
            <>
              {remaining !== null && <OfferBanner remaining={remaining} />}

              {cancelled && (
                <AbandonReason
                  disabled={loading !== null}
                  retryLabel={busy(current.id) ? redirecting : "Réessayer le paiement"}
                  monthlyLabel={busy("weekly") ? redirecting : "Prendre 1 semaine à 10 €"}
                  onRetry={() => choose(current.id)}
                  onMonthly={() => choose("weekly")}
                  question={question}
                />
              )}

              <Guarantee />
              <StepTitle className="mt-2">
                {/* In a fragment: shown at once, written once in the page. */}
                <>{title}</>
              </StepTitle>
              {grid}
              <div ref={ctaRef}>
                {payButton}
                {error && !exitOpen && <p className="mt-3 text-center font-body text-[13px] text-red-400">{error}</p>}
              </div>
              <SecurePayment applePay={applePay} />
              <ConsentBoxes />
            </>
          )}
        </div>

        <div>
          <section className="mt-[52px] lg:mt-0">
            <SalesTitle>Ce que tu débloques</SalesTitle>
            <ul className="flex flex-col gap-3">
              {UNLOCKS.map((item) => (
                <li key={item.label} className="flex items-start gap-3 rounded-[12px] border border-white/[0.09] px-4 py-3.5">
                  <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full border border-success bg-success/[0.12] text-success">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  <span>
                    <strong className="block font-body text-[15px] font-semibold leading-snug text-ink">{item.label}</strong>
                    <span className="mt-0.5 block font-body text-[12.5px] text-ink-faint">{availability(item.feature)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-[52px]">
            <SalesTitle>Les questions qu&apos;on nous pose</SalesTitle>
            <div className="flex flex-col gap-2.5">
              {FAQ.map((item) => (
                <details key={item.q} className="group rounded-[12px] border border-white/[0.09] px-4 py-[13px]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-body text-[15px] font-semibold leading-snug text-ink">
                    {item.q}
                    <span aria-hidden className="text-ink-faint transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-2.5 font-body text-[14px] leading-[1.6] text-ink-muted">{item.a}</p>
                </details>
              ))}
            </div>
            {question && (
              <p className="mt-3 font-body text-[13px] text-ink-faint">
                Une autre question ?{" "}
                <a href={question} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
                  Écris-nous sur WhatsApp
                </a>
              </p>
            )}
          </section>

          <section className="mt-[52px]">
            <SalesTitle>Ce qu&apos;ils en disent</SalesTitle>
            <ReviewList />
          </section>

          {canBuy && (
            // On a computer the plans stay one scroll away: no need to repeat them.
            <section className="mt-[52px] border-t border-white/[0.07] pt-7 lg:hidden">
              <SalesTitle>Reprends là où tu en étais</SalesTitle>
              <div className="flex flex-col gap-[18px]">
                {grid}
                {payButton}
                <p className="flex items-center justify-center gap-1.5 font-body text-[13px] font-semibold text-success">
                  <ShieldCheck className="size-4" /> Paiement sécurisé, encaissé par Stripe
                </p>
              </div>
            </section>
          )}

          <p className="mt-8 font-body text-[11.5px] leading-relaxed text-ink-faint">
            Dès 16 ans. Formules 1 semaine, 1 mois et 3 mois&nbsp;: renouvellement automatique au prix indiqué (le prix réduit est gardé tant que tu ne
            résilies pas), résiliable à tout moment. Formule à vie&nbsp;: paiement unique, sans renouvellement.{" "}
            <Link href="/conditions" className="underline underline-offset-2">
              CGV
            </Link>{" "}
            ·{" "}
            <Link href="/remboursement" className="underline underline-offset-2">
              Remboursement
            </Link>
          </p>
        </div>
      </div>

      {/* Sticky bar while the main button is off screen (phones). */}
      <AnimatePresence>
        {inApp && (
          <InAppCheckout
            clientSecret={inApp}
            onClose={() => {
              track("in_app_checkout_closed", { tier });
              setInApp(null);
              setClosedInApp(true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {!ctaVisible && !exitOpen && canBuy && (
          <motion.div
            initial={{ y: 80 }}
            animate={{ y: 0 }}
            exit={{ y: 80 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="fixed inset-x-0 bottom-0 z-[90] border-t border-ink/10 bg-canvas/95 px-4 py-3 backdrop-blur-md sm:hidden"
          >
            <div className="mx-auto flex max-w-[560px] items-center justify-between gap-3">
              <p className="font-body text-[15px] text-ink">
                <span className="font-semibold">{current.price}</span> <span className="text-ink-muted">{current.period}</span>
              </p>
              <GoButton className="px-5 py-3 text-[14px]" disabled={loading !== null} onClick={() => choose(current.id)}>
                Continuer
              </GoButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* The lifetime plan for less, to someone about to leave. */}
      <AnimatePresence>
        {exitOpen && (
          <motion.div
            className="fixed inset-0 z-[130] flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button type="button" aria-label="Fermer" onClick={() => setExitOpen(false)} className="absolute inset-0 bg-black/75 backdrop-blur-sm" />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="exit-title"
              initial={{ y: 20, scale: 0.97 }}
              animate={{ y: 0, scale: 1 }}
              className="relative w-full max-w-md rounded-2xl border border-ink/12 bg-canvas-raised p-6"
            >
              <button
                type="button"
                onClick={() => setExitOpen(false)}
                aria-label="Fermer"
                className="absolute right-4 top-4 text-ink-faint transition-colors hover:text-ink"
              >
                <X className="size-5" />
              </button>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-amber-300">Avant de partir</p>
              <h3 id="exit-title" className="mt-2 font-display text-[26px] font-semibold leading-tight text-ink">
                L&apos;accès à vie à {euros(EXIT_OFFER_CENTS)}, une seule fois.
              </h3>
              <p className="mt-2 font-body text-[14px] leading-relaxed text-ink-muted">
                Tout, pour toujours, en un seul paiement : ton idée, ton site, tes plans, tes scripts vidéo, le coach IA et
                l&apos;accompagnement. Au lieu de {lifetime.price} sur cette page.
              </p>
              <div className="mt-5">
                <ConsentBoxes />
              </div>
              <GoButton className="mt-5 w-full" disabled={loading !== null} onClick={() => choose("lifetime", "exit")}>
                {busy("lifetime:exit") ? redirecting : `Je prends l'accès à vie à ${euros(EXIT_OFFER_CENTS)}`}
              </GoButton>
              {error && <p className="mt-3 text-center font-body text-[13px] text-red-400">{error}</p>}
              <button
                type="button"
                onClick={() => setExitOpen(false)}
                className="mt-3 w-full text-center font-body text-[13px] text-ink-faint underline-offset-2 hover:underline"
              >
                Non merci
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
