"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Clock, CreditCard, Hourglass, Landmark, Minus, Plus, Search, Tag, Target, TrendingUp, Video } from "lucide-react";
import { BRAND_PATHS, BuildingPage, IDEAS, LiveScreen, slug, Ticker, type Idea } from "@/components/simulation/simulation";
import { cn } from "@/lib/utils";

// The simulation to film on a computer: the ideas (dark), seven quick
// questions in light mode, the figure, the site being made, then the site.
// Keys 1 to 5 answer, Enter goes on, so one hand can film. Nothing is saved.

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const FONT = "font-[family-name:var(--font-sim)]";
const eur = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} €`;
const MAX_GOAL = 30_000;
/** Before they gave a goal. */
const EXAMPLE_GOAL = 10_000;

const SCREENS = ["ideas", "goal", "deadline", "price", "payments", "hours", "help", "potential", "build", "live"] as const;
type Screen = (typeof SCREENS)[number];
const QUESTIONS = 7;

const BANNERS: Record<string, [string, string]> = {
  RelanceFacture: ["#7b2ff7", "#c026d3"],
  AvisBoost: ["#1d6bff", "#22b8f0"],
  AgendaCoiff: ["#c813e8", "#ff3fb4"],
  MenuFlash: ["#ff5a1f", "#ffb020"],
  CoachPlan: ["#0aa36c", "#5ddc4a"],
  AnnonceImmo: ["#0e7490", "#38d3c4"],
};
const FIT = [97, 94, 92, 91, 89, 88];

const DEADLINES = [["aujourdhui", "Aujourd'hui"], ["semaine", "Cette semaine"], ["mois", "Dans le mois"]] as const;
const PRICES = [[9, "Facile à vendre"], [29, "Le bon équilibre"], [79, "Pour les pros"], [199, "Haut de gamme"]] as const;
const HOURS = ["15 minutes", "30 minutes", "1 heure", "Toute la journée"];
const BANKS = ["BNP Paribas", "Société Générale", "Crédit Agricole", "Crédit Mutuel", "CIC", "Caisse d'Épargne", "Banque Populaire", "LCL", "La Banque Postale", "Fortuneo", "Hello bank!", "N26", "Nickel", "Monabanq", "Trade Republic", "Lydia", "bunq", "Qonto"];
const WHEN: Record<string, string> = { aujourdhui: "ce soir", semaine: "cette semaine", mois: "ce mois-ci" };

/* ───────────────────────── flow ───────────────────────── */

export function LaunchSimulation() {
  const [screen, setScreen] = useState<Screen>("ideas");
  const [ideaIndex, setIdeaIndex] = useState(0);
  const [goal, setGoal] = useState(0);
  const [deadline, setDeadline] = useState("aujourdhui");
  const [price, setPrice] = useState(29);
  const [banks, setBanks] = useState(false);
  const [zoom, setZoom] = useState(100);
  const idea = IDEAS[ideaIndex];
  const at = SCREENS.indexOf(screen);

  const go = (to: Screen) => {
    setBanks(false);
    setScreen(to);
    document.getElementById("simulation-scroll")?.scrollTo({ top: 0 });
  };
  const next = () => go(SCREENS[at + 1]);
  const back = () => (banks ? setBanks(false) : go(SCREENS[Math.max(0, at - 1)]));
  const restart = () => {
    setGoal(0);
    go("ideas");
  };

  if (screen === "live")
    return (
      <Shell>
        <LiveScreen idea={idea} price={price} onReplay={restart} />
      </Shell>
    );
  if (screen === "build")
    return (
      <Shell className="bg-[#eef3f1]">
        <Build idea={idea} price={price} zoom={zoom} onDone={next} />
      </Shell>
    );
  if (screen === "ideas")
    return (
      <Shell className="bg-[#0b0c12] text-white">
        <TopBar dark zoom={zoom} setZoom={setZoom} />
        <Ideas
          zoom={zoom}
          onPick={(i) => {
            setIdeaIndex(i);
            setPrice(IDEAS[i].price);
            go("goal");
          }}
        />
      </Shell>
    );

  const clients = Math.max(1, Math.ceil((Math.max(goal, price) * 1.03) / price));
  let content: React.ReactNode = null;
  if (screen === "goal") content = <Goal goal={goal} setGoal={setGoal} onNext={next} />;
  if (screen === "deadline")
    content = (
      <Question icon={Clock} kicker="Ton échéance" strong="En combien de temps" soft="tu veux avoir ta première vente ?">
        <Answers
          cols="sm:grid-cols-3"
          options={DEADLINES.map(([id, label]) => ({ id, body: <Label>{label}</Label> }))}
          onPick={(id) => {
            setDeadline(id);
            next();
          }}
        />
      </Question>
    );
  if (screen === "price")
    content = (
      <Question icon={Tag} kicker="Ton prix" strong="Quel prix tu veux" soft="facturer à tes clients ?">
        <Answers
          wide
          cols="grid-cols-2 lg:grid-cols-4"
          options={PRICES.map(([p, note]) => ({
            id: String(p),
            body: (
              <span className="block">
                <span className={cn(FONT, "block text-[34px] font-bold leading-none tracking-[-0.04em]")}>{p} €</span>
                <span className="mt-2 block text-[14px] text-neutral-500">{note}</span>
                <span className="-mr-5 mt-4 block rounded-[9px] bg-[#1b1d21] px-2 py-2 sm:-mr-6 text-center text-white">
                  <b className="block text-[15px] font-semibold">{Math.ceil(Math.max(goal, p) / p).toLocaleString("fr-FR")} clients</b>
                  <span className="block text-[12.5px] text-white/75">pour {eur(Math.max(goal, p))} / mois</span>
                </span>
              </span>
            ),
          }))}
          onPick={(id) => {
            setPrice(Number(id));
            next();
          }}
        />
      </Question>
    );
  if (screen === "payments")
    content = (
      <Question key={banks ? "banks" : "pay"} icon={CreditCard} kicker="Tes paiements" strong="Sur quoi tu veux" soft="recevoir tes paiements ?">
        {banks ? (
          <BankList onPick={next} />
        ) : (
          <Answers
            wide
            cols="grid-cols-2 lg:grid-cols-4 lg:[&>*:last-child]:col-span-4 max-lg:[&>*:last-child]:col-span-2"
            options={[
              { id: "paypal", body: <Pay name="PayPal" mark={<Path d={BRAND_PATHS.paypal} color="#1a2f8f" />} /> },
              { id: "revolut", body: <Pay name="Revolut" mark={<Path d={BRAND_PATHS.revolut} color="#111" />} /> },
              { id: "bourso", body: <Pay name="BoursoBank" mark={<Initial text="B" bg="#d6006f" />} /> },
              { id: "pixpay", body: <Pay name="Pixpay" mark={<Initial text="P" bg="#12b5c4" />} /> },
              { id: "autre", body: <Pay name="Autre" mark={<Landmark className="size-6" />} /> },
            ]}
            onPick={(id) => (id === "autre" ? setBanks(true) : next())}
          />
        )}
      </Question>
    );
  if (screen === "hours")
    content = (
      <Question icon={Hourglass} kicker="Ton temps" strong="Combien de temps" soft="tu peux y consacrer au maximum par jour ?">
        <Answers cols="grid-cols-2" options={HOURS.map((h) => ({ id: h, body: <Label>{h}</Label> }))} onPick={next} />
      </Question>
    );
  if (screen === "help")
    content = (
      <Question icon={Video} kicker="Ton marketing" strong="Tu veux qu'on le fasse à ta place ?" soft="(automatisé)">
        <Answers cols="grid-cols-2" options={["Oui", "Non"].map((h) => ({ id: h, body: <Label>{h}</Label> }))} onPick={next} />
      </Question>
    );
  if (screen === "potential")
    content = (
      <Question icon={TrendingUp} kicker="Dernière étape" strong="On chiffre ton potentiel.">
        <p className={cn(FONT, "text-[clamp(60px,min(9vw,14vh),112px)] font-extrabold leading-none tracking-[-0.055em]")}>
          <Ticker value={clients * price} duration={2.4} />
        </p>
        <p className="mx-auto mt-5 max-w-[520px] text-balance text-[18px] leading-relaxed text-neutral-600">
          Soit <b className="font-semibold text-black">{clients.toLocaleString("fr-FR")} clients à {price} €</b> par mois. En t&apos;y mettant maintenant, ta première vente peut tomber <b className="font-semibold italic text-black">{WHEN[deadline]}</b>.
        </p>
        <Go onClick={next}>Lancer mon business</Go>
        <p className="mt-5 text-[13px] text-neutral-400">Un scénario calculé sur tes réponses, pas une promesse.</p>
      </Question>
    );

  return (
    <Shell className="bg-[radial-gradient(90%_80%_at_50%_45%,#ffffff_0%,#f3f6f5_48%,#dfe8e6_100%)] text-[#1b1d21]">
      <div className="flex min-h-[100dvh] flex-col">
        <TopBar zoom={zoom} setZoom={setZoom} />
        <div className="px-4 pt-5 sm:px-8">
          <div className="flex items-center gap-3 text-[14px]">
            <button type="button" onClick={back} aria-label="Retour" className="flex size-9 items-center justify-center rounded-full border border-black/10 bg-white/70 hover:bg-white">
              <ArrowLeft className="size-4" />
            </button>
            <button type="button" onClick={restart} className="rounded-full border border-black/10 bg-white/70 px-3.5 py-1.5 font-mono text-[11.5px] uppercase tracking-[0.1em] text-neutral-500 hover:text-black">Recommencer</button>
            <span className="truncate text-neutral-500">Pour <b className="font-semibold text-black">{idea.title}</b></span>
            <span className="ml-auto whitespace-nowrap font-mono text-[13px] tabular-nums text-neutral-500">{String(at).padStart(2, "0")} / {String(QUESTIONS).padStart(2, "0")}</span>
          </div>
          <div className="mt-4 flex gap-1.5">
            {Array.from({ length: QUESTIONS }, (_, i) => (
              <span key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-black/10">
                <motion.span className="block h-full bg-[#1b1d21]" initial={false} animate={{ width: i < at ? "100%" : "0%" }} transition={{ duration: 0.5, ease: EASE }} />
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center px-4 py-5 sm:px-8" style={{ zoom: zoom / 100 }}>
          <AnimatePresence mode="wait">
            <motion.div key={screen + banks} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3, ease: EASE }} className="w-full short:[zoom:0.86]">
              {content}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </Shell>
  );
}

/* ───────────────────────── parts ───────────────────────── */

function Shell({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div id="simulation-scroll" data-fullscreen className={cn("fixed inset-0 z-[100] overflow-y-auto overscroll-contain font-body", className)}>
      {children}
    </div>
  );
}

function Brand({ dark, className }: { dark?: boolean; className?: string }) {
  return (
    <span className={cn(FONT, "flex items-center gap-2.5 text-[22px] font-bold tracking-[-0.04em]", className)}>
      <svg viewBox="0 0 200 155" className="h-[0.95em] w-auto" aria-hidden>
        <path d="M195 5H105C75 5 52 30 45 70H150C160 40 175 20 195 5Z" fill={dark ? "#fff" : "#1b1d21"} />
        <path d="M150 83H45C20 83 5 110 0 150H100C125 150 145 115 150 83Z" fill="#335CAB" />
      </svg>
      <span>SaaSFounder<span className="opacity-45">.eu</span></span>
    </span>
  );
}

function TopBar({ dark, zoom, setZoom }: { dark?: boolean; zoom: number; setZoom: (n: number) => void }) {
  const button = "flex size-7 items-center justify-center rounded-full hover:bg-current/10";
  return (
    <header className={cn("flex h-16 items-center justify-between gap-4 border-b px-4 sm:px-8", dark ? "border-white/10 bg-[#0b0c12]" : "border-black/[0.07] bg-white/80")}>
      <Brand dark={dark} />
      <div className="flex items-center gap-4 text-[14px]">
        <span className={cn("hidden items-center gap-1 rounded-full border px-1.5 py-1 font-mono text-[12px] sm:flex", dark ? "border-white/15 text-white/70" : "border-black/10 text-neutral-500")}>
          <button type="button" aria-label="Réduire" onClick={() => setZoom(Math.max(70, zoom - 10))} className={button}><Minus className="size-3.5" /></button>
          <span className="w-11 text-center tabular-nums">{zoom} %</span>
          <button type="button" aria-label="Agrandir" onClick={() => setZoom(Math.min(150, zoom + 10))} className={button}><Plus className="size-3.5" /></button>
        </span>
        <Link href="/" className={cn("flex items-center gap-1.5 whitespace-nowrap", dark ? "text-white/80 hover:text-white" : "text-neutral-600 hover:text-black")}>
          <ArrowLeft className="size-4" /> <span className="max-sm:sr-only">Retour à l&apos;accueil</span>
        </Link>
      </div>
    </header>
  );
}

function Ideas({ onPick, zoom }: { onPick: (i: number) => void; zoom: number }) {
  return (
    <div className="mx-auto max-w-[1080px] px-4 pb-20 pt-10 sm:px-8 sm:pt-14" style={{ zoom: zoom / 100 }}>
      <h1 className={cn(FONT, "text-balance text-[38px] font-bold leading-[1.02] tracking-[-0.045em] sm:text-[56px]")}>
        Tes idées sont prêtes. <span className="text-white/50">Choisis la tienne.</span>
      </h1>
      <div className="mt-9 flex flex-col gap-6">
        {IDEAS.map((idea, i) => {
          const [from, to] = BANNERS[idea.title];
          return (
            <motion.article
              key={idea.title}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.55, ease: EASE }}
              className="overflow-hidden rounded-[24px] border-2 bg-[#14151d]"
              style={{ borderColor: i === 0 ? from : "rgba(255,255,255,0.1)" }}
            >
              <div className="relative h-[120px] overflow-hidden sm:h-[150px]" style={{ background: `linear-gradient(100deg, ${from}, ${to})` }}>
                <svg viewBox="0 0 1000 150" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
                  <circle cx="880" cy="30" r="90" fill="#fff" opacity="0.18" />
                  <path d="M0 110 L150 60 L290 105 L440 45 L600 108 L760 62 L1000 112 V150 H0Z" fill="#fff" opacity="0.18" />
                  <path d="M0 132 L200 88 L380 128 L560 84 L760 130 L1000 92 V150 H0Z" fill="#fff" opacity="0.2" />
                </svg>
                <span className={cn(FONT, "absolute -bottom-7 left-6 text-[130px] font-extrabold leading-none text-transparent [-webkit-text-stroke:2px_rgba(255,255,255,0.45)]")} aria-hidden>{idea.title[0]}</span>
                <span className="absolute left-5 top-4 rounded-full bg-black/45 px-3 py-1 font-mono text-[11.5px] font-semibold uppercase tracking-[0.1em]">N°{i + 1}{i === 0 && " · La plus prometteuse"}</span>
                <span className="absolute right-5 top-4 rounded-[12px] bg-black/45 px-3 py-1.5 text-center">
                  <b className={cn(FONT, "block text-[22px] font-bold leading-none")}>{FIT[i]} %</b>
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-white/80">compatible</span>
                </span>
              </div>
              <div className="p-5 sm:p-7">
                <h2 className={cn(FONT, "text-[30px] font-bold leading-none tracking-[-0.04em] sm:text-[36px]")}>{idea.title}</h2>
                <p className="mt-2.5 text-[18px] text-white/85">{idea.pitch}</p>
                <p className="mt-2 text-[15px] text-white/55">{idea.target}</p>
                <div className="mt-5 rounded-[16px] border-l-4 border-[#4ade3b] bg-[#12301c] p-5">
                  <p className="text-[#5cf04a]"><b className={cn(FONT, "text-[38px] font-bold leading-none tracking-[-0.045em] sm:text-[46px]")}>{eur(idea.price * 100)}</b> <span className="text-[17px]">/ mois</span></p>
                  <p className="mt-1.5 text-[15px] text-white/75">si tu atteins 100 clients à {idea.price} €</p>
                  <p className="mt-3 inline-block rounded-full bg-[#4ade3b] px-3.5 py-1 text-[14px] font-semibold text-[#06210b]">{Math.ceil(EXAMPLE_GOAL / idea.price)} clients suffisent pour {eur(EXAMPLE_GOAL)} / mois</p>
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <button type="button" onClick={() => onPick(i)} className="flex h-[54px] items-center gap-2 rounded-[14px] bg-gradient-to-b from-[#6bf152] to-[#35c423] px-7 text-[17px] font-bold text-[#06210b] transition-transform active:scale-[0.97]">
                    Lancer cette idée <ArrowRight className="size-5" />
                  </button>
                  <span className="text-[15px] text-white/55">Site, paiement et plan marketing inclus</span>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </div>
  );
}

function Question({ icon: Icon, kicker, strong, soft, children }: { icon: typeof Clock; kicker: string; strong: string; soft?: string; children: React.ReactNode }) {
  return (
    <div className="text-center">
      <span className="mx-auto flex size-[clamp(42px,6.5vh,56px)] items-center justify-center rounded-[16px] border border-black/10 bg-white shadow-[0_8px_24px_-12px_rgba(0,0,0,0.25)]"><Icon className="size-6" strokeWidth={1.8} /></span>
      <p className="mt-4 font-mono text-[12.5px] uppercase tracking-[0.16em] text-neutral-500">{kicker}</p>
      <h1 className={cn(FONT, "mx-auto mt-3 max-w-[900px] text-balance text-[38px] font-bold leading-[1.02] tracking-[-0.05em] sm:text-[clamp(40px,min(4.5vw,8vh),68px)]")}>
        {strong} {soft && <span className="block text-balance text-neutral-500">{soft}</span>}
      </h1>
      <div className="mt-[clamp(18px,3.5vh,32px)]">{children}</div>
    </div>
  );
}

function Go({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  useEffect(() => {
    if (disabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      onClick();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClick, disabled]);
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="mt-[clamp(20px,3.6vh,36px)] inline-flex h-[58px] items-center gap-2.5 rounded-[14px] bg-[#1b1d21] px-9 text-[18px] font-semibold text-white transition-[transform,opacity] active:scale-[0.97] disabled:opacity-30">
      {children} <ArrowRight className="size-5" />
    </button>
  );
}

function Goal({ goal, setGoal, onNext }: { goal: number; setGoal: (n: number) => void; onNext: () => void }) {
  const at = (goal / MAX_GOAL) * 100;
  return (
    <Question icon={Target} kicker="Ton objectif" strong="Combien tu souhaites atteindre" soft="par mois avec ce site ?">
      <p className={cn(FONT, "text-[clamp(60px,min(9vw,14vh),112px)] font-extrabold leading-none tracking-[-0.055em] tabular-nums")}>{eur(goal)}</p>
      <p className="mt-3 text-[17px] text-neutral-500">soit <b className="font-semibold text-black">{eur(goal / 30)}</b> par jour</p>
      <div className="mx-auto mt-[clamp(18px,3.4vh,32px)] max-w-[640px]">
        <input
          type="range"
          min={0}
          max={MAX_GOAL}
          step={25}
          value={goal}
          onChange={(e) => setGoal(Number(e.target.value))}
          aria-label="Ton objectif par mois"
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full [&::-moz-range-thumb]:size-7 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[5px] [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-[#1b1d21] [&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[5px] [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[#1b1d21] [&::-webkit-slider-thumb]:shadow-[0_3px_14px_rgba(0,0,0,0.35)]"
          style={{ background: `linear-gradient(90deg, #1b1d21 ${at}%, rgba(0,0,0,0.13) ${at}%)` }}
        />
        <p className="mt-3 flex justify-between font-mono text-[13px] text-neutral-500"><span>0 €</span><span>{eur(MAX_GOAL)}</span></p>
      </div>
      <Go onClick={onNext} disabled={goal === 0}>Lancer mon business</Go>
    </Question>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => <span className={cn(FONT, "text-[22px] font-bold leading-tight tracking-[-0.03em]")}>{children}</span>;
const Path = ({ d, color }: { d: string; color: string }) => <svg viewBox="0 0 24 24" className="size-6" fill={color} aria-hidden><path d={d} /></svg>;
const Initial = ({ text, bg }: { text: string; bg: string }) => <span className="flex size-7 items-center justify-center rounded-[8px] text-[15px] font-bold text-white" style={{ background: bg }}>{text}</span>;
const Pay = ({ name, mark }: { name: string; mark: React.ReactNode }) => <span className="flex flex-col gap-3">{mark}<Label>{name}</Label></span>;

/** Cards to click, or to answer with the number keys. */
function Answers({ options, onPick, cols, wide }: { options: { id: string; body: React.ReactNode }[]; onPick: (id: string) => void; cols: string; wide?: boolean }) {
  const [picked, setPicked] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function pick(id: string) {
    if (picked) return;
    setPicked(id);
    timer.current = window.setTimeout(() => onPick(id), 320);
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Number keys without Shift on a French keyboard too.
      const n = Number(/^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1]);
      if (n >= 1 && n <= options.length && !e.metaKey && !e.ctrlKey) pick(options[n - 1].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <>
      <div className={cn("mx-auto grid gap-3 text-left", wide ? "max-w-[920px]" : "max-w-[720px]", cols)}>
        {options.map((o, i) => (
          <motion.button
            key={o.id}
            type="button"
            onClick={() => pick(o.id)}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 + i * 0.05, duration: 0.35, ease: EASE }}
            className={cn("relative rounded-[18px] border-2 bg-white p-4 pr-9 text-left sm:p-5 sm:pr-11 transition-[border-color,box-shadow,scale] hover:border-black/40 active:scale-[0.98]", picked === o.id ? "border-[#1b1d21] shadow-[0_14px_34px_-16px_rgba(0,0,0,0.5)]" : "border-black/[0.08]")}
          >
            <span className="absolute right-3.5 top-3.5 flex size-6 items-center justify-center rounded-[7px] border border-black/10 font-mono text-[11.5px] text-neutral-500">{picked === o.id ? <Check className="size-3.5 text-black" strokeWidth={3} /> : i + 1}</span>
            {o.body}
          </motion.button>
        ))}
      </div>
      <p className="mt-6 hidden text-[13.5px] text-neutral-400 sm:block">Astuce : tape <kbd className="rounded border border-black/10 bg-white px-1.5 py-0.5 font-mono text-[12px]">1</kbd> à <kbd className="rounded border border-black/10 bg-white px-1.5 py-0.5 font-mono text-[12px]">{options.length}</kbd> pour répondre.</p>
    </>
  );
}

function BankList({ onPick }: { onPick: () => void }) {
  const [query, setQuery] = useState("");
  const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const found = BANKS.filter((b) => plain(b).includes(plain(query)));
  return (
    <div className="mx-auto max-w-[520px] text-left">
      <label className="flex h-14 items-center gap-3 rounded-[14px] border-2 border-black/10 bg-white px-4 focus-within:border-black/50">
        <Search className="size-5 text-neutral-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cherche ta banque" aria-label="Cherche ta banque" className="min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-neutral-400" />
      </label>
      <ul className="mt-3 flex h-[clamp(150px,30vh,300px)] flex-col gap-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
        {found.map((b) => (
          <li key={b}><button type="button" onClick={onPick} className="w-full rounded-[12px] border border-black/[0.08] bg-white px-4 py-3 text-left text-[16px] font-medium hover:border-black/40">{b}</button></li>
        ))}
        {!found.length && <li className="py-4 text-center text-neutral-500">Aucune banque à ce nom.</li>}
      </ul>
    </div>
  );
}

/* ───────────────────────── the site being made ───────────────────────── */

const PHASE_MS = 3600;
const TICK = 60;

function Build({ idea, price, zoom, onDone }: { idea: Idea; price: number; zoom: number; onDone: () => void }) {
  const [ms, setMs] = useState(0);
  const phases = [
    { short: "Idée", title: "Recherche de ton idée", lines: ["lecture de tes réponses…", "analyse de ton marché…", "notation des idées…", `${idea.title} retenue`] },
    { short: "Logo", title: "Création de ton logo", lines: ["croquis…", "tracé au propre…", "logo validé"] },
    { short: "Style", title: "Choix de ton style", lines: ["couleurs…", "typographie…", "style validé"] },
    { short: "Site", title: "Construction de ton site", lines: ["structure des pages…", "écriture des textes…", "branchement du paiement…", `${slug(idea.title)}.fr est prêt`] },
  ];
  const total = phases.length * PHASE_MS + 900;
  const done = ms >= total;
  useEffect(() => {
    const id = window.setInterval(() => setMs((n) => n + TICK), TICK);
    return () => window.clearInterval(id);
  }, []);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });
  useEffect(() => {
    if (done) doneRef.current();
  }, [done]);

  const p = Math.min(phases.length - 1, Math.floor(ms / PHASE_MS));
  const inside = Math.min(1, (ms - p * PHASE_MS) / PHASE_MS);
  const phase = phases[p];
  const line = phase.lines[Math.min(phase.lines.length - 1, Math.floor(inside * phase.lines.length))];
  const typed = line.slice(0, Math.ceil(((inside * phase.lines.length) % 1 || 1) * line.length * 2.2));
  const percent = Math.min(100, Math.round((ms / (phases.length * PHASE_MS)) * 100));

  return (
    <div className="grid min-h-[100dvh] items-center gap-8 px-5 py-8 text-[#1b1d21] sm:px-12 lg:grid-cols-[minmax(320px,0.75fr)_1.25fr] lg:gap-16" style={{ zoom: zoom / 100 }}>
      <div className="min-w-0">
        <Brand className="text-[30px] sm:text-[42px]" />
        <ol className="mt-7 flex max-w-[380px] gap-2 lg:flex-col">
          {phases.map((x, i) => (
            <li key={x.short} className={cn("flex h-10 flex-1 items-center justify-center rounded-full border font-mono text-[12px] uppercase tracking-[0.06em] transition-colors sm:tracking-[0.14em] lg:flex-none", i === p ? "border-[#1b1d21] bg-[#1b1d21] text-white" : i < p ? "border-black/25 text-[#1b1d21]" : "border-black/10 text-neutral-400")}>
              {i < p ? <Check className="mr-2 size-3.5 max-sm:hidden" strokeWidth={3} /> : <span className="mr-2 max-sm:hidden">0{i + 1}</span>}{x.short}
            </li>
          ))}
        </ol>
        <p className="mt-9 font-mono text-[12.5px] uppercase tracking-[0.14em] text-neutral-500">Étape {p + 1} / {phases.length}</p>
        <h1 className={cn(FONT, "mt-2 text-[32px] font-bold leading-[1.05] tracking-[-0.045em] sm:text-[42px]")}>{phase.title}</h1>
        <p className="mt-3 h-6 font-mono text-[15px] text-neutral-500">{typed}<span className="ml-0.5 inline-block h-4 w-px animate-pulse bg-black align-middle" /></p>
        <div className="mt-4 flex max-w-[460px] items-center gap-4">
          <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-black/10"><span className="block h-full bg-[#1b1d21]" style={{ width: `${percent}%` }} /></span>
          <span className="w-12 font-mono text-[14px] tabular-nums">{percent} %</span>
        </div>
      </div>
      <div className="relative min-h-[340px] min-w-0 lg:min-h-[520px]">
        <AnimatePresence mode="wait">
          <motion.div key={p} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: 0.35, ease: EASE }} className="flex min-h-[inherit] items-center justify-center">
            {p === 0 && <Radar idea={idea} t={inside} />}
            {p === 1 && <LogoDraw idea={idea} t={inside} />}
            {p === 2 && <Styles idea={idea} t={inside} />}
            {p === 3 && <div className="w-full"><BuildingPage idea={idea} price={price} stage={3 + Math.floor(inside * 8)} /></div>}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Ideas around the radar; the chosen one stays. */
function Radar({ idea, t }: { idea: Idea; t: number }) {
  const spots = [[24, 22], [78, 18], [80, 60], [62, 86], [18, 74], [46, 7]];
  return (
    <div className="relative aspect-square w-full max-w-[540px]">
      {[100, 72, 44].map((s) => <span key={s} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black/10" style={{ width: `${s}%`, height: `${s}%` }} />)}
      <motion.span className="absolute inset-0 rounded-full" style={{ background: "conic-gradient(from 0deg, rgba(51,92,171,0.35), transparent 70deg)" }} animate={{ rotate: 360 }} transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }} />
      <span className="absolute left-1/2 top-1/2 flex size-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#1b1d21] text-white"><Search className="size-8" /></span>
      {IDEAS.map((x, i) => {
        const seen = t > 0.1 + i * 0.09;
        const chosen = x.title === idea.title;
        const over = t > 0.76;
        return (
          <motion.span
            key={x.title}
            initial={false}
            animate={{ opacity: seen ? (over && !chosen ? 0.25 : 1) : 0, scale: seen ? (over && chosen ? 1.18 : 1) : 0.6 }}
            transition={{ duration: 0.35, ease: EASE }}
            className={cn("absolute flex items-center gap-2 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[12px] font-semibold sm:px-3.5 sm:py-2 sm:text-[16px]", over && chosen ? "border-[#1b1d21] bg-[#1b1d21] text-white" : "border-black/10 bg-white")}
            style={{ left: `${spots[i][0]}%`, top: `${spots[i][1]}%`, x: "-50%", y: "-50%" }}
          >
            <span className="size-2.5 rounded-full" style={{ background: x.color }} /> {x.title}
          </motion.span>
        );
      })}
    </div>
  );
}

function LogoDraw({ idea, t }: { idea: Idea; t: number }) {
  const final = t > 0.72;
  return (
    <div className="flex flex-col items-center gap-8">
      <svg viewBox="0 0 200 200" className="w-[min(62vw,320px)]" aria-hidden>
        {[50, 100, 150].map((x) => <g key={x} stroke="rgba(0,0,0,0.09)" strokeDasharray="3 4"><path d={`M${x} 0V200`} /><path d={`M0 ${x}H200`} /></g>)}
        <circle cx="100" cy="100" r="86" fill="none" stroke="rgba(0,0,0,0.09)" />
        <motion.rect x="28" y="28" width="144" height="144" rx="40" stroke={idea.color} strokeWidth="3" initial={{ pathLength: 0, fillOpacity: 0 }} animate={{ pathLength: 1, fillOpacity: final ? 1 : 0 }} fill={idea.color} transition={{ pathLength: { duration: 1.5 }, fillOpacity: { duration: 0.4 } }} />
        <text x="100" y="137" textAnchor="middle" fontSize="104" fontWeight="800" className={FONT} fill={final ? "#fff" : t > 0.32 ? idea.color : "none"} stroke={idea.color} strokeWidth={t > 0.32 ? 0 : 1.5} opacity={t > 0.15 ? 1 : 0}>{idea.title[0]}</text>
      </svg>
      <motion.p animate={{ opacity: final ? 1 : 0, y: final ? 0 : 10 }} className={cn(FONT, "text-[38px] font-bold tracking-[-0.045em] sm:text-[54px]")}>{idea.title}</motion.p>
    </div>
  );
}

function Styles({ idea, t }: { idea: Idea; t: number }) {
  const styles = [
    { name: "Sombre", bg: "#12131a", ink: "#ffffff", accent: "#f5c542" },
    { name: "Moderne", bg: "#ffffff", ink: "#15171c", accent: idea.color },
    { name: "Chaleureux", bg: "#fbf1e4", ink: "#3b2416", accent: "#d9622b" },
  ];
  const final = t > 0.66;
  return (
    <div className="grid w-full grid-cols-3 items-center gap-3 sm:gap-6">
      {styles.map((s, i) => (
        <motion.div
          key={s.name}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: final && i !== 1 ? 0.3 : 1, y: 0, scale: final ? (i === 1 ? 1.08 : 0.92) : 1 }}
          transition={{ duration: 0.45, delay: t < 0.2 ? i * 0.15 : 0, ease: EASE }}
          className={cn("rounded-[20px] border-2 p-4 sm:p-6", final && i === 1 ? "border-[#1b1d21] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.5)]" : "border-black/10")}
          style={{ background: s.bg, color: s.ink }}
        >
          <p className={cn(FONT, "text-[34px] font-bold leading-none tracking-[-0.05em] sm:text-[60px]")}>Aa</p>
          <span className="mt-5 block h-2 w-full rounded-full opacity-25" style={{ background: s.ink }} />
          <span className="mt-2 block h-2 w-2/3 rounded-full opacity-25" style={{ background: s.ink }} />
          <span className="mt-5 block h-9 rounded-full sm:h-11" style={{ background: s.accent }} />
          <p className="mt-4 text-[13px] font-semibold sm:text-[16px]">{s.name}</p>
        </motion.div>
      ))}
    </div>
  );
}
