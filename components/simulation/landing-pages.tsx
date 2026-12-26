"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, animate, motion, MotionConfig, useInView, useMotionValue, useScroll, useTransform, type MotionValue } from "framer-motion";
import { Archivo, Bricolage_Grotesque, Fraunces, Inter_Tight, Newsreader, Space_Grotesk } from "next/font/google";
import { ArrowRight, Check, ChevronDown, Globe, MessageSquare, MoveHorizontal, Star, X } from "lucide-react";

// The six sites the simulation "launches". Each one keeps a single hue from
// top to bottom and tells one story through light: the night turns to sunrise
// when the invoice is paid, the salon wakes up once its day is full, the visit
// ends at dusk. Colour never cuts: sections are transparent over a continuous
// background, and the light only changes inside a photograph that explains it.
// Demos can be tapped and dragged. Photos: Unsplash licence, free to use, in
// public/images/lp. Demo figures are labelled as examples, no invented quotes.

const interTight = Inter_Tight({ subsets: ["latin"], preload: false });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], preload: false });
const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], preload: false });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], preload: false });
const archivo = Archivo({ subsets: ["latin"], preload: false });
const newsreader = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], preload: false });

const EASE = [0.22, 1, 0.36, 1] as const;

type Props = { price: number; url: string };

/* ───────────────────────── shared pieces ───────────────────────── */

function Reveal({ children, delay = 0, className, y = 28 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.7, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Wrap({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-5 sm:px-8 lg:max-w-[1320px] lg:px-12 ${className}`}>{children}</div>;
}

/** A cycling index for looping demos. */
function useTick(length: number, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % length), ms);
    return () => clearInterval(t);
  }, [length, ms]);
  return i;
}

function Faq({ items, line, text, muted, open: openColor }: { items: { q: string; a: string }[]; line: string; text: string; muted: string; open: string }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="flex flex-col" style={{ borderTop: `1px solid ${line}` }}>
      {items.map((f, i) => (
        <div key={f.q} style={{ borderBottom: `1px solid ${line}` }}>
          <button type="button" onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-4 py-5 text-left">
            <span className="text-[16px] font-semibold sm:text-[17px]" style={{ color: text }}>
              {f.q}
            </span>
            <motion.span animate={{ rotate: open === i ? 180 : 0 }} transition={{ duration: 0.3 }} style={{ color: open === i ? openColor : muted }}>
              <ChevronDown className="size-5" />
            </motion.span>
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
                <p className="pb-5 pr-8 text-[15px] leading-relaxed" style={{ color: muted }}>
                  {f.a}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

function Footer({ name, url, logo, line, muted, tagline }: { name: string; url: string; logo: ReactNode; line: string; muted: string; tagline: string }) {
  return (
    <footer style={{ borderTop: `1px solid ${line}` }}>
      <Wrap className="flex flex-col gap-6 py-10 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-xs">
          {logo}
          <p className="mt-3 text-[14px] leading-relaxed" style={{ color: muted }}>
            {tagline}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-12 gap-y-2 text-[14px]" style={{ color: muted }}>
          <span>Fonctionnalités</span>
          <span>Mentions légales</span>
          <span>Tarifs</span>
          <span>CGV</span>
          <span>FAQ</span>
          <span>Confidentialité</span>
        </div>
      </Wrap>
      <Wrap className="pb-8 text-[13px]">
        <span style={{ color: muted }}>
          © 2026 {name} · {url}
        </span>
      </Wrap>
    </footer>
  );
}

/* ───────────────────────── logos ───────────────────────── */

function LogoRelance({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="9" fill={"#2747e8"} />
        <path d="M10 8h8l4 4v12a1 1 0 0 1-1 1H10a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" fill="#fff" />
        <path d="M18 8v4h4" fill="#bfdbfe" />
        <path d="M12.5 19.5a3.6 3.6 0 1 0 1.2-3.4" stroke="#1d4ed8" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="m12.2 14.6.9 2.2 2.2-.7" stroke="#1d4ed8" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`text-[19px] font-bold tracking-[-0.03em] ${light ? "text-white" : "text-[#0b1220]"}`}>
        relance<span className={light ? "text-[#9db8ff]" : "text-[#2563eb]"}>facture</span>
      </span>
    </span>
  );
}

function LogoAvis() {
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <path d="M6 5h20a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H14l-6 5v-5H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" fill="#f5b544" />
        <path d="m16 8.5 1.9 3.9 4.3.6-3.1 3 .7 4.3-3.8-2-3.8 2 .7-4.3-3.1-3 4.3-.6Z" fill="#2a1a0e" />
      </svg>
      <span className="text-[21px] font-extrabold tracking-[-0.04em]">avisboost</span>
    </span>
  );
}

function LogoAgenda() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <circle cx="16" cy="16" r="15" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="11.5" cy="20.5" r="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="20.5" cy="20.5" r="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M13.4 18.3 21 7.5M18.6 18.3 11 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span className={`${fraunces.className} text-[22px] font-medium italic tracking-[-0.02em]`}>Agenda Coiff</span>
    </span>
  );
}

function LogoMenu() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#ffab5c" />
        <path d="M7 7h6v2H9v4H7Zm18 0v6h-2V9h-4V7ZM7 25v-6h2v4h4v2Zm18 0h-6v-2h4v-4h2Z" fill="#14110f" />
        <path d="M17.5 9 12 17h3.6l-1.1 6 5.5-8h-3.6Z" fill="#14110f" />
      </svg>
      <span className={`${spaceGrotesk.className} text-[20px] font-bold tracking-[-0.03em] text-white`}>
        MENU<span className="text-[#ffab5c]">FLASH</span>
      </span>
    </span>
  );
}

function LogoCoach() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="16" fill="#c6ff3d" />
        <path d="M8 21h3v-5H8Zm6.5 0h3V11h-3ZM21 21h3v-8h-3Z" fill="#0c0a14" />
        <path d="m8 13 6-5 4 3 6-4" stroke="#0c0a14" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`${archivo.className} text-[20px] font-black uppercase italic tracking-[-0.02em] text-white`}>CoachPlan</span>
    </span>
  );
}

function LogoImmo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="7" fill="#24494a" />
        <path d="M6 15 16 7l10 8" stroke="#f4d6a4" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M10 17h12M10 21h12M10 25h7" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className={`${newsreader.className} text-[23px] font-medium tracking-[-0.02em]`}>
        Annonce<span className="italic">Immo</span>
      </span>
    </span>
  );
}

/** A full-screen scene that plays on its own once visible and rewinds when it has left the screen. */
function Scene({ steps, ms = 1300, children, tall = false }: { steps: number; ms?: number; tall?: boolean; children: (stage: number, p: MotionValue<number>) => ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const playing = useInView(ref, { amount: tall ? 0.4 : 0.5 });
  const near = useInView(ref);
  const p = useMotionValue(0);
  const [stage, setStage] = useState(0);
  useEffect(() => {
    if (!playing || stage >= steps - 1) return;
    const id = window.setTimeout(() => setStage((v) => v + 1), ms);
    return () => window.clearTimeout(id);
  }, [playing, stage, steps, ms]);
  useEffect(() => {
    if (!playing) return;
    const c = animate(p, 1, { duration: 5 * (1 - p.get()), ease: "easeInOut" });
    return () => c.stop();
  }, [playing, p]);
  useEffect(() => {
    if (near) return;
    const id = window.setTimeout(() => {
      setStage(0);
      p.set(0);
    }, 200);
    return () => window.clearTimeout(id);
  }, [near, p]);
  return (
    <section ref={ref} className={`relative overflow-hidden ${tall ? "" : "h-[calc(100svh-44px)] min-h-[640px]"}`}>
      {children(stage, p)}
    </section>
  );
}

/** The page's main button: brings the price into view. */
function Cta({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={(e) => e.currentTarget.closest("[data-lp]")?.querySelector("[data-prix]")?.scrollIntoView({ behavior: "smooth", block: "center" })}
      className={`inline-flex min-h-[54px] items-center justify-center gap-2 px-7 text-[17px] font-bold ${className}`}
      style={style}
    >
      {children}
    </motion.button>
  );
}

function Typed({ text, speed = 26 }: { text: string; speed?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= text.length) return;
    const t = window.setTimeout(() => setN((v) => v + 1), speed);
    return () => window.clearTimeout(t);
  }, [n, text.length, speed]);
  return (
    <>
      {text.slice(0, n)}
      {n < text.length && <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[0.15em] animate-pulse bg-current" />}
    </>
  );
}

const HERO = "relative flex min-h-[calc(100svh-44px)] flex-col overflow-hidden";

/* ───────────────────────── section kit: one hue per site, one continuous light ───────────────────────── */

type Theme = { bg: string; ink: string; muted: string; line: string; accent: string; on: string; card: string; cardLine: string; glow: string; display: string; r: number };

const Skin = createContext<Theme>({} as Theme);
const useSkin = () => useContext(Skin);

const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .5 0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E")`;

/** A stretch of page in one light. Its sections have no background of their own, so nothing cuts between them. */
function Act({ t, children }: { t: Theme; children: ReactNode }) {
  const glows = [
    [88, 14, 60],
    [6, 34, 70],
    [94, 56, 60],
    [10, 78, 70],
  ].map(([x, y, w]) => `radial-gradient(max(${w}vw, 420px) 900px at ${x}% ${y}%, ${t.glow}, transparent 70%)`);
  return (
    <Skin.Provider value={t}>
      <div className="relative" style={{ color: t.ink, backgroundColor: t.bg, backgroundImage: [`linear-gradient(to bottom, ${t.bg}, transparent 700px)`, `linear-gradient(to top, ${t.bg}, transparent 900px)`, ...glows].join(",") }}>
        <span aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: GRAIN }} />
        <div className="relative">{children}</div>
      </div>
    </Skin.Provider>
  );
}

const FADES = {
  top: "linear-gradient(to bottom, transparent, #000 30%)",
  bottom: "linear-gradient(to bottom, #000 45%, transparent)",
  both: "linear-gradient(to bottom, transparent, #000 28%, #000 70%, transparent)",
  none: undefined,
};

/** A photograph that drifts as you scroll and melts into the page at its edges. */
function Photo({ src, fade = "both", pos = "50% 50%", className = "", eager = false, scrim, style }: { src: string; fade?: keyof typeof FADES; pos?: string; className?: string; eager?: boolean; scrim?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-5%", "5%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.18, 1.1]);
  return (
    <div ref={ref} aria-hidden className={`absolute inset-0 overflow-hidden ${className}`} style={{ maskImage: FADES[fade], WebkitMaskImage: FADES[fade], ...style }}>
      <motion.img src={`/images/lp/${src}.webp`} alt="" fetchPriority={eager ? "high" : "low"} decoding="async" className="size-full object-cover" style={{ y, scale, objectPosition: pos }} />
      {scrim && <span className="absolute inset-0" style={{ background: `linear-gradient(to bottom, ${scrim})` }} />}
    </div>
  );
}

/** Words come into focus one after the other. */
function Words({ children, em, className = "" }: { children: string; em?: string; className?: string }) {
  const t = useSkin();
  const words = (s: string, accent: boolean) =>
    s.split(" ").map((w, i) => (
      <span key={`${accent}${i}`}>
        <motion.span className="inline-block" style={accent ? { color: t.accent } : undefined} variants={{ off: { opacity: 0, y: "0.45em", filter: "blur(12px)" }, on: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.9, ease: EASE } } }}>
          {w}
        </motion.span>{" "}
      </span>
    ));
  return (
    <motion.span initial="off" whileInView="on" viewport={{ once: true, amount: 0.4 }} transition={{ staggerChildren: 0.07 }} className={`block ${className}`}>
      {words(children, false)}
      {em && words(em, true)}
    </motion.span>
  );
}

function H2({ children, em, className = "" }: { children: string; em?: string; className?: string }) {
  const t = useSkin();
  return (
    <h2 className={`${t.display} text-[46px] leading-[0.98] sm:text-[80px] lg:text-balance ${className}`}>
      <Words em={em}>{children}</Words>
    </h2>
  );
}

const PAD = "relative py-24 sm:py-36";

function useCard(): CSSProperties {
  const t = useSkin();
  return { background: t.card, border: `1px solid ${t.cardLine}`, borderRadius: t.r + 8, boxShadow: "0 40px 90px -50px rgba(0,0,0,.55)" };
}

function Marquee({ items, className = "" }: { items: string[]; className?: string }) {
  const mask = "linear-gradient(to right, transparent, #000 18%, #000 82%, transparent)";
  return (
    <div className="overflow-hidden py-10 opacity-60" style={{ maskImage: mask, WebkitMaskImage: mask }}>
      <motion.div className={`flex w-max whitespace-nowrap ${className}`} animate={{ x: ["0%", "-50%"] }} transition={{ duration: 34, repeat: Infinity, ease: "linear" }}>
        {[0, 1].map((k) => (
          <span key={k} className="flex" aria-hidden={k === 1}>
            {[...items, ...items].map((x, i) => (
              <span key={i} className="px-7">
                {x}
              </span>
            ))}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/** The same place before and after: grey and dim, then lit. Drag, or watch it sweep once. */
function BeforeAfter({ title, em, photo, pos, before, after }: { title: string; em?: string; photo: string; pos?: string; before: string[]; after: string[] }) {
  const t = useSkin();
  const [v, setV] = useState(100);
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  useEffect(() => {
    if (!seen) return;
    const c = animate(100, 3, { duration: 2.4, delay: 0.7, ease: EASE, onUpdate: setV });
    return () => c.stop();
  }, [seen]);
  const side = (label: string, rows: string[], good: boolean) => (
    <div className="relative size-full text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/images/lp/${photo}.webp`} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" style={{ objectPosition: pos, filter: good ? "none" : "grayscale(1) brightness(.5)" }} />
      <span className="absolute inset-0" style={{ background: good ? "linear-gradient(to bottom, rgba(0,0,0,.05) 25%, rgba(0,0,0,.74) 66%)" : "linear-gradient(to bottom, rgba(0,0,0,.2), rgba(0,0,0,.7) 62%)" }} />
      <div className="absolute inset-x-0 bottom-0 px-7 pb-[84px] sm:px-12">
        <p className={`${t.display} text-[44px] sm:text-[64px]`}>{label}</p>
        <ul className="mt-4 flex flex-col gap-3 text-[17px] leading-snug sm:text-[22px]">
          {rows.map((r) => (
            <li key={r} className="flex min-h-[48px] items-center gap-3">
              {good ? <Check className="size-6 shrink-0" strokeWidth={3} /> : <X className="size-6 shrink-0 opacity-70" strokeWidth={3} />}
              <span>{r}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
  return (
    <section className={PAD}>
      <Wrap>
        <H2 em={em}>{title}</H2>
        <div ref={ref} className="relative mt-10 h-[560px] overflow-hidden shadow-[0_60px_120px_-50px_rgba(0,0,0,0.7)]" style={{ borderRadius: t.r + 12 }}>
          <div className="absolute inset-0">{side("Après", after, true)}</div>
          <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - v}% 0 0)` }}>
            {side("Avant", before, false)}
          </div>
          <span className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-white/80 shadow-[0_0_30px_6px_rgba(255,255,255,0.45)]" style={{ left: `${v}%` }}>
            <span className="absolute bottom-4 left-1/2 flex size-12 -translate-x-1/2 items-center justify-center rounded-full bg-white text-black shadow-xl">
              <MoveHorizontal className="size-6" />
            </span>
          </span>
          <input type="range" min={0} max={100} value={v} onChange={(e) => setV(Number(e.target.value))} aria-label="Comparer avant et après" className="absolute inset-0 size-full cursor-ew-resize opacity-0 [touch-action:pan-y]" />
        </div>
      </Wrap>
    </section>
  );
}

function Steps({ title, em, steps }: { title: string; em?: string; steps: [string, string][] }) {
  const t = useSkin();
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] });
  return (
    <section className={PAD}>
      <Wrap>
        <H2 em={em}>{title}</H2>
        <ol ref={ref} className="relative mt-14 pl-9 sm:pl-14 lg:mt-16 lg:grid lg:grid-cols-3 lg:gap-12 lg:pl-0">
          <span className="absolute inset-y-2 left-[3px] w-px lg:hidden" style={{ background: t.line }} />
          <motion.span className="absolute inset-y-2 left-[2px] w-[3px] origin-top rounded-full lg:hidden" style={{ scaleY: scrollYProgress, background: t.accent, boxShadow: `0 0 24px 2px ${t.accent}` }} />
          {steps.map(([a, b], i) => (
            <li key={a} className="pb-14 last:pb-0 lg:pb-0">
              {/* Computer: three columns under one line that lights up. */}
              <span className="mb-8 hidden h-[3px] overflow-hidden rounded-full lg:block" style={{ background: t.line }}>
                <motion.span className="block h-full origin-left" style={{ background: t.accent }} initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, amount: 0.9 }} transition={{ duration: 0.9, delay: 0.3 + i * 0.7, ease: EASE }} />
              </span>
              <Reveal delay={i * 0.12}>
                <b className="block text-[29px] leading-[1.05] tracking-[-0.035em] sm:text-[44px] lg:text-[36px]">{a}</b>
                <span className="mt-3 block max-w-xl text-[18px] leading-snug sm:text-[21px]" style={{ color: t.muted }}>
                  {b}
                </span>
                {i < steps.length - 1 && <span className="sr-only">Puis</span>}
              </Reveal>
            </li>
          ))}
        </ol>
      </Wrap>
    </section>
  );
}

function Calc({ title, label, min, max, start, compute, unit, note }: { title: string; label: (n: number) => string; min: number; max: number; start: number; compute: (n: number) => number; unit: string; note: string }) {
  const t = useSkin();
  const [n, setN] = useState(start);
  return (
    <section className={PAD}>
      <Wrap className="text-center">
        <H2>{title}</H2>
        <Reveal delay={0.1} className="mt-10">
          <p className={`${t.display} bg-clip-text text-[min(31vw,230px)] leading-[1.02] tabular-nums text-transparent`} style={{ backgroundImage: `linear-gradient(to bottom, ${t.ink}, ${t.accent} 85%)` }}>
            {Math.round(compute(n)).toLocaleString("fr-FR")}
          </p>
          <p className="text-[22px] font-semibold leading-tight sm:text-[30px]">{unit}</p>
          <label className="mx-auto mt-10 block max-w-xl text-[18px]">
            {label(n)}
            <input type="range" min={min} max={max} value={n} onChange={(e) => setN(Number(e.target.value))} className="mt-4 block h-11 w-full cursor-pointer [touch-action:pan-y]" style={{ accentColor: t.accent }} />
          </label>
          <p className="mt-3 text-[15px]" style={{ color: t.muted }}>
            {note}
          </p>
        </Reveal>
      </Wrap>
    </section>
  );
}

/** One capability and its small working demo. */
function Show({ title, em, text, demo, flip = false }: { title: string; em?: string; text: string; demo: ReactNode; flip?: boolean }) {
  const t = useSkin();
  return (
    <section className={PAD}>
      <Wrap className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
        <div className={flip ? "lg:order-2" : ""}>
          <H2 em={em}>{title}</H2>
          <Reveal delay={0.15}>
            <p className="mt-5 max-w-md text-[19px] leading-snug" style={{ color: t.muted }}>
              {text}
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.1} y={50}>
          {demo}
        </Reveal>
      </Wrap>
    </section>
  );
}

/** The page passes from one light to the other inside a photograph: both edges carry the colour of the act they touch. */
function Bridge({ from, to, photo, pos, light, children, tall = false }: { from: Theme; to: Theme; photo?: string; pos?: string; light: number; children: ReactNode; tall?: boolean }) {
  return (
    <div className={`relative ${tall ? "min-h-[max(128svh,980px)]" : "min-h-[115svh]"}`} style={{ background: `linear-gradient(to bottom, ${from.bg}, ${to.bg})` }}>
      {photo && <Photo src={photo} pos={pos} />}
      <motion.div aria-hidden className="absolute inset-0" initial={false} animate={{ opacity: 1 - light }} transition={{ duration: 1.6, ease: "easeInOut" }} style={{ background: `linear-gradient(to bottom, ${from.bg}, ${from.bg}cc 70%, transparent)` }} />
      <span aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: GRAIN }} />
      {children}
    </div>
  );
}

/** Closing shot: the photograph opens from a window to the full width of the screen. */
function Final({ photo, pos, tint = "0,0,0", title, cta }: { photo: string; pos?: string; tint?: string; title: string; cta: string }) {
  const t = useSkin();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 95%", "start 10%"] });
  const clipPath = useTransform(scrollYProgress, (v) => `inset(${(1 - v) * 12}% ${(1 - v) * 16}% ${(1 - v) * 22}% round ${(1 - v) * 48}px)`);
  return (
    <section ref={ref} className="relative min-h-[100svh]">
      <motion.div className="absolute inset-0" style={{ clipPath }}>
        <Photo src={photo} pos={pos} fade="bottom" scrim={`rgba(${tint},.5), rgba(${tint},.28) 60%, transparent`} />
      </motion.div>
      <Wrap className="relative flex min-h-[86svh] flex-col items-center justify-center text-center text-white">
        <h2 className={`${t.display} text-[60px] leading-[0.92] [text-shadow:0_4px_50px_rgba(0,0,0,0.5)] sm:text-[140px] lg:text-balance`}>
          <Words>{title}</Words>
        </h2>
        <Cta className="mt-10 w-full max-w-sm bg-white text-[#111]" style={{ borderRadius: t.r }}>
          {cta} <ArrowRight className="size-5" />
        </Cta>
      </Wrap>
    </section>
  );
}

function PriceGlow({ children }: { children: ReactNode }) {
  const t = useSkin();
  return (
    <section data-prix className={`${PAD} overflow-x-clip px-5`}>
      <span aria-hidden className="absolute inset-0" style={{ background: `radial-gradient(min(80vw, 620px) 50% at 50% 50%, ${t.accent}4d, transparent)` }} />
      <div className="relative">{children}</div>
    </section>
  );
}

function Questions({ items }: { items: { q: string; a: string }[] }) {
  const t = useSkin();
  return (
    <Wrap className="max-w-4xl py-20">
      <Faq line={t.line} text={t.ink} muted={t.muted} open={t.accent} items={items} />
    </Wrap>
  );
}

/* Small demos. */

function Chat({ msgs }: { msgs: [boolean, string][] }) {
  const t = useSkin();
  return (
    <motion.div initial="off" whileInView="on" viewport={{ once: true, amount: 0.4 }} transition={{ staggerChildren: 0.6 }} className="mx-auto flex w-full max-w-[420px] flex-col gap-3 px-5 pb-8 pt-9 text-[17px] leading-snug" style={{ ...useCard(), borderRadius: 44 }}>
      {msgs.map(([me, x]) => (
        <motion.p key={x} variants={{ off: { opacity: 0, y: 24, scale: 0.92, filter: "blur(8px)" }, on: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" } }} transition={{ duration: 0.6, ease: EASE }} className={`max-w-[84%] rounded-[22px] px-4 py-3 ${me ? "self-end rounded-br-[5px]" : "self-start rounded-bl-[5px]"}`} style={me ? { background: t.accent, color: t.on } : { background: t.line }}>
          {x}
        </motion.p>
      ))}
    </motion.div>
  );
}

function Bars({ data, note }: { data: [string, number][]; note: string }) {
  const t = useSkin();
  const max = Math.max(...data.map((d) => d[1]));
  return (
    <div className="p-6" style={useCard()}>
      <motion.div initial="off" whileInView="on" viewport={{ once: true, amount: 0.4 }} transition={{ staggerChildren: 0.1 }} className="flex h-[270px] items-end gap-3">
        {data.map(([l, v]) => (
          <div key={l} className="flex h-full flex-1 flex-col justify-end text-center">
            <b className="text-[17px] tabular-nums">{v}</b>
            <motion.span variants={{ off: { scaleY: 0 }, on: { scaleY: 1 } }} transition={{ duration: 1, ease: EASE }} className="mt-1 block origin-bottom rounded-t-[10px]" style={{ height: `${(v / max) * 76}%`, background: `linear-gradient(to bottom, ${t.accent}, ${t.accent}22)` }} />
            <span className="mt-2 text-[14px]" style={{ color: t.muted }}>
              {l}
            </span>
          </div>
        ))}
      </motion.div>
      <p className="mt-3 text-[14px]" style={{ color: t.muted }}>
        {note}
      </p>
    </div>
  );
}

function Rows({ rows }: { rows: [string, string][] }) {
  const t = useSkin();
  return (
    <motion.ul initial="off" whileInView="on" viewport={{ once: true, amount: 0.4 }} transition={{ staggerChildren: 0.22 }} className="px-6 py-3" style={useCard()}>
      {rows.map(([a, b], i) => (
        <motion.li key={a} variants={{ off: { opacity: 0, x: 40 }, on: { opacity: 1, x: 0 } }} transition={{ duration: 0.7, ease: EASE }} className="flex min-h-[78px] items-center gap-4" style={i ? { borderTop: `1px solid ${t.line}` } : undefined}>
          <span className="size-2.5 shrink-0 rounded-full" style={{ background: t.accent, boxShadow: `0 0 16px 3px ${t.accent}88` }} />
          <span className="py-2 leading-tight">
            <b className="block text-[18px]">{a}</b>
            <span className="mt-1 block text-[16px]" style={{ color: t.muted }}>
              {b}
            </span>
          </span>
        </motion.li>
      ))}
    </motion.ul>
  );
}

/** Tap an option, the answer rewrites itself. */
function Pick({ options }: { options: [string, string][] }) {
  const t = useSkin();
  const id = useId();
  const [i, setI] = useState(0);
  return (
    <div className="p-6" style={useCard()}>
      <div className="flex flex-wrap gap-2">
        {options.map(([l], k) => (
          <button key={l} type="button" aria-pressed={k === i} onClick={() => setI(k)} className="relative min-h-[46px] rounded-full px-4 text-[16px] font-semibold" style={{ background: t.line }}>
            {k === i && <motion.span layoutId={id} transition={{ duration: 0.45, ease: EASE }} className="absolute inset-0 rounded-full" style={{ background: t.accent }} />}
            <span className="relative transition-colors duration-300" style={k === i ? { color: t.on } : undefined}>
              {l}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-6 min-h-[176px] text-[22px] font-medium leading-snug">
        <Typed key={i} text={options[i][1]} speed={16} />
      </p>
    </div>
  );
}

/* Themes. */

const night = (o: Partial<Theme> & Pick<Theme, "bg" | "accent" | "on" | "glow" | "display">): Theme => ({ ink: "#ffffff", muted: "rgba(255,255,255,.72)", line: "rgba(255,255,255,.13)", card: "rgba(255,255,255,.06)", cardLine: "rgba(255,255,255,.13)", r: 18, ...o });
const day = (o: Partial<Theme> & Pick<Theme, "bg" | "ink" | "muted" | "accent" | "glow" | "display">): Theme => ({ on: "#ffffff", line: "rgba(30,15,10,.12)", card: "rgba(255,255,255,.78)", cardLine: "rgba(255,255,255,.9)", r: 18, ...o });

/* ───────────────────────── 1. RelanceFacture: a long night, then the money comes in with the sun ───────────────────────── */

const INVOICES = [
  { c: "Studio Lumen", n: "F-2026-118", a: 1200 },
  { c: "Atelier Nord", n: "F-2026-121", a: 680 },
  { c: "Maison Clé", n: "F-2026-124", a: 2450 },
];

function InvoiceStack() {
  const tick = useTick(6, 1300);
  const current = Math.floor(tick / 2);
  const stamped = tick % 2 === 1;
  const total = INVOICES.slice(0, current + (stamped ? 1 : 0)).reduce((s, i) => s + i.a, 0);
  return (
    <div className="relative mx-auto h-[340px] w-full max-w-[420px] [perspective:1100px]">
      {INVOICES.map((inv, k) => {
        const pos = (k - current + 3) % 3;
        return (
          <motion.div
            key={inv.n}
            style={{ zIndex: 3 - pos }}
            animate={pos === 2 ? { x: [0, 340, 0], y: -56, scale: 0.84, rotateY: [-14, 30, -14], rotateZ: 3, opacity: [1, 0, 0.55] } : { x: 0, y: pos * -30, scale: 1 - pos * 0.08, rotateY: -14, rotateZ: 3, opacity: 1 - pos * 0.2 }}
            initial={false}
            transition={{ duration: 0.9, ease: EASE }}
            className="absolute inset-x-7 top-14 h-[250px] rounded-[16px] bg-[linear-gradient(140deg,#ffffff,#d9e2ff)] p-6 text-[#0d1330] shadow-[0_50px_90px_-20px_rgba(0,0,0,0.8)]"
          >
            <p className="text-[13px] text-[#4b5578]">Facture {inv.n}</p>
            <p className="mt-0.5 text-[21px] font-bold tracking-[-0.03em]">{inv.c}</p>
            <div className="mt-5 space-y-2.5">
              {[88, 72, 54].map((w) => (
                <span key={w} className="block h-2 rounded-full bg-[#0d1330]/10" style={{ width: `${w}%` }} />
              ))}
            </div>
            <p className="mt-6 text-[42px] font-bold leading-none tracking-[-0.05em]">{inv.a.toLocaleString("fr-FR")} €</p>
            {pos === 0 && stamped && (
              <motion.span initial={{ scale: 1.6, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} transition={{ type: "spring", stiffness: 420, damping: 26 }} className="absolute right-5 top-[88px] rounded-[10px] border-[4px] border-[#2747e8] bg-white/70 px-4 py-1 text-[32px] font-black uppercase tracking-[-0.02em] text-[#2747e8]">
                Payée
              </motion.span>
            )}
          </motion.div>
        );
      })}
      <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center">
        <span className="flex items-baseline gap-2 rounded-full border border-white/20 bg-[#0a1130]/80 px-5 py-3 backdrop-blur-md">
          <span className="text-[14px] text-white/70">Encaissé</span>
          <motion.b key={total} initial={{ y: 8, opacity: 0.3 }} animate={{ y: 0, opacity: 1 }} className="text-[22px] tabular-nums tracking-[-0.03em]">
            {total.toLocaleString("fr-FR")} €
          </motion.b>
        </span>
      </div>
    </div>
  );
}

const RELANCES = [
  ["J+1", "Bonjour, petit rappel pour la facture F-2026-118. Tout est en ordre de votre côté ?"],
  ["J+7", "Sauf erreur, la facture est toujours en attente. Vous pouvez la régler ici en un clic."],
  ["J+15", "Dernier rappel avant mise en demeure. Le lien de paiement est toujours actif."],
  ["Payé.", "Studio Lumen a payé 1 200 €"],
];

function RelanceFacture({ price, url }: Props) {
  const display = "font-bold tracking-[-0.055em]";
  const A = night({ bg: "#080b1c", accent: "#9db8ff", on: "#080b1c", glow: "rgba(72,96,220,.30)", display });
  const B = day({ bg: "#fbefe6", ink: "#0d1330", muted: "#545a75", accent: "#2747e8", glow: "rgba(255,196,160,.55)", display });
  return (
    <div className={interTight.className}>
      <Act t={A}>
        <div className={HERO}>
          <Photo src="relance-dusk" fade="bottom" eager scrim="rgba(8,11,28,.55),rgba(8,11,28,.15) 35%" />
          <Wrap className="relative flex items-center justify-between py-4">
            <LogoRelance light />
            <Cta className="!min-h-[42px] rounded-full border border-white/25 bg-white/10 !px-4 !text-[14px] backdrop-blur-md">Essayer</Cta>
          </Wrap>
          <Wrap className="relative grid flex-1 items-center gap-4 pb-6 pt-2 lg:grid-cols-2">
            <div>
              <h1 className="text-[min(15.2vw,62px)] font-bold leading-[0.92] tracking-[-0.06em] sm:text-[112px]">
                <Words>Payé.</Words>
                <Words>Sans relancer.</Words>
              </h1>
              <p className="mt-4 max-w-md text-[18px] leading-snug text-white/85">Tes factures en retard se relancent toutes seules, jusqu&apos;au virement.</p>
              <Cta className="mt-7 rounded-[16px] bg-white text-[#0d1330] max-lg:!hidden">
                Essayer 14 jours gratuits <ArrowRight className="size-5" />
              </Cta>
            </div>
            <InvoiceStack />
          </Wrap>
          <Wrap className="relative pb-6 lg:hidden">
            <Cta className="w-full rounded-[16px] bg-white text-[#0d1330]">
              Essayer 14 jours gratuits <ArrowRight className="size-5" />
            </Cta>
          </Wrap>
        </div>
        <Marquee items={["Freelances", "Artisans", "Agences", "Consultants", "Photographes", "Studios"]} className="text-[26px] font-semibold tracking-[-0.03em]" />
        <Show title="Tu choisis" em="le ton." text="Cordial avec un bon client, ferme avec un habitué du retard. Touche pour essayer." demo={<Pick options={[["Cordial", "Bonjour Paul, j'espère que tout va bien. Je me permets un petit rappel pour la facture de mars."], ["Ferme", "Bonjour Paul, la facture de mars est échue depuis 7 jours. Merci de la régler cette semaine."], ["Dernier rappel", "Bonjour Paul, sans règlement sous 8 jours, je devrai engager une mise en demeure."]]} />} />
        <Show flip title="Tu vois tout" em="arriver." text="Un seul écran : ce qui est payé, ce qui est relancé, ce qui reste à venir." demo={<Rows rows={[["Studio Lumen, 1 200 €", "Payée ce matin par carte"], ["Atelier Nord, 680 €", "Relancée hier, lien ouvert"], ["Maison Clé, 2 450 €", "Prochaine relance jeudi"], ["Café Nino, 340 €", "En pause, à ta demande"]]} />} />
      </Act>

      <Scene steps={4} ms={1700} tall>
        {(s) => (
          <Bridge from={A} to={B} photo="relance-dawn" pos="34% 50%" light={[0.12, 0.34, 0.6, 1][s]}>
            <motion.div initial={false} animate={{ color: s === 3 ? "#0d1330" : "#ffffff" }} transition={{ duration: 1.2 }} className="absolute inset-x-0 top-[34%]">
              <Wrap className="lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-x-16">
                <p className="text-[19px] font-semibold lg:col-span-2 lg:text-[24px]">{s < 3 ? "La relance part toute seule" : "Et ton argent arrive"}</p>
                <motion.p key={s} initial={{ y: 40, opacity: 0, filter: "blur(16px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }} transition={{ duration: 0.9, ease: EASE }} className="text-[min(31vw,240px)] font-bold leading-[1] tracking-[-0.07em]">
                  {RELANCES[s][0]}
                </motion.p>
                <motion.p key={`m${s}`} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, delay: 0.15, ease: EASE }} className={`mt-5 max-w-md rounded-[22px] p-5 text-[18px] leading-snug backdrop-blur-xl lg:mt-0 lg:max-w-none lg:rounded-[30px] lg:p-9 lg:text-[26px] ${s === 3 ? "bg-white/75 font-semibold" : "border border-white/20 bg-white/10"}`}>
                  {RELANCES[s][1]}
                </motion.p>
              </Wrap>
            </motion.div>
          </Bridge>
        )}
      </Scene>

      <Act t={B}>
        <Steps title="Prêt avant la fin de" em="ton café." steps={[["Importe tes factures", "Un fichier ou ton outil de facturation : tout arrive d'un coup."], ["Valide tes trois messages", "Ils sont déjà écrits. Garde-les ou mets-les à ta façon."], ["Retourne travailler", "Tu reçois une notification à chaque paiement."]]} />
        <BeforeAfter title="Récupère" em="tes soirées." photo="relance-lake" before={["Un tableur à vérifier chaque semaine", "Le message gênant que tu repousses", "Des factures oubliées depuis des mois"]} after={["Chaque facture est suivie toute seule", "Le bon mot part au bon moment", "Tu es prévenu dès que l'argent arrive"]} />
        <Show title="Et ta trésorerie" em="respire." text="Suis tes encaissements mois par mois, sans ouvrir un tableur." demo={<Bars note="Exemple d'encaissements, en centaines d'euros" data={[["Jan", 12], ["Fév", 15], ["Mar", 21], ["Avr", 26], ["Mai", 33], ["Juin", 38]]} />} />
        <Calc title="Combien d'heures tu perds ?" label={(n) => `${n} factures en retard par mois`} min={1} max={30} start={8} compute={(n) => n * 0.75} unit="heures rendues chaque mois" note="Calcul : 3 relances de 15 minutes par facture." />
        <PriceGlow>
          <Reveal className="mx-auto max-w-md">
            <div className="relative -rotate-2 rounded-[18px] bg-white p-7 shadow-[0_60px_110px_-40px_rgba(39,71,232,0.6)]">
              <div className="flex justify-between text-[14px] text-[#545a75]">
                <span>Facture n° 001</span>
                <span>À ton nom</span>
              </div>
              <p className="mt-5 text-[88px] font-bold leading-none tracking-[-0.07em]">{price} €</p>
              <p className="mt-1 text-[17px] text-[#545a75]">par mois, la seule que tu paieras avec plaisir.</p>
              <ul className="mt-6 text-[16px]">
                {["Factures et clients illimités", "Relances e-mail et SMS", "Lien de paiement intégré"].map((x) => (
                  <li key={x} className="flex justify-between border-t border-dashed border-[#0d1330]/15 py-3">
                    {x} <span className="font-semibold">inclus</span>
                  </li>
                ))}
                <li className="flex justify-between border-t-2 border-[#0d1330] py-3 text-[18px] font-bold">
                  À payer aujourd&apos;hui <span>0 €</span>
                </li>
              </ul>
              <button type="button" className="mt-4 min-h-[56px] w-full rounded-[14px] bg-[#2747e8] text-[17px] font-bold text-white">
                Commencer mes 14 jours
              </button>
              <p className="mt-3 text-center text-[14px] text-[#545a75]">Sans engagement</p>
            </div>
          </Reveal>
        </PriceGlow>
        <Questions
          items={[
            { q: "Mes clients sauront que c'est automatique ?", a: "Non. Les messages partent de ton adresse e-mail, signés de ton nom, avec le ton que tu as choisi." },
            { q: "Où va l'argent ?", a: "Directement sur ton compte bancaire. RelanceFacture ne touche jamais à tes paiements." },
            { q: "Il y a un engagement ?", a: "Aucun. L'abonnement se résilie à tout moment depuis ton espace." },
            { q: "Je peux mettre une relance en pause ?", a: "Oui, facture par facture, en un geste. Utile quand un client t'a prévenu d'un retard." },
            { q: "Ça marche avec mon outil de facturation ?", a: "Si ton outil exporte un fichier CSV, oui. Tu l'importes et les factures sont reconnues." },
            { q: "Et si le client paie entre-temps ?", a: "La séquence s'arrête aussitôt. Personne ne reçoit de rappel pour une facture réglée." },
          ]}
        />
        <Final photo="relance-dawn" pos="34% 50%" tint="34,40,110" title="Fais-toi payer." cta="Essayer 14 jours gratuits" />
        <Footer name="RelanceFacture" url={url} logo={<LogoRelance />} line={B.line} muted={B.muted} tagline="Les relances de factures automatiques pour les indépendants." />
      </Act>
    </div>
  );
}

/* ───────────────────────── 2. AvisBoost: the bakery goes from dark to golden ───────────────────────── */

const NOTES = [4.1, 4.2, 4.4, 4.5, 4.7, 4.8, 4.8, 4.8];
const STAR = "m12 1.6 3.2 6.5 7.2 1-5.2 5 1.2 7.2L12 17.9l-6.4 3.4 1.2-7.2-5.2-5 7.2-1Z";

function StarRow({ value, className = "" }: { value: number; className?: string }) {
  const id = useId();
  return (
    <div className={`flex gap-1 ${className}`} aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className="flex-1">
          <defs>
            <clipPath id={`${id}-${i}`}>
              <motion.rect x="0" y="0" height="24" initial={false} animate={{ width: Math.min(1, Math.max(0, value - i)) * 24 }} transition={{ duration: 0.8, ease: EASE }} />
            </clipPath>
            <linearGradient id={`${id}-g${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffdf9a" />
              <stop offset="1" stopColor="#ef9a1f" />
            </linearGradient>
          </defs>
          <path d={STAR} fill="currentColor" opacity=".18" />
          <path d={STAR} fill={`url(#${id}-g${i})`} clipPath={`url(#${id}-${i})`} />
        </svg>
      ))}
    </div>
  );
}

function RatingHero() {
  const t = useTick(NOTES.length, 1300);
  const note = NOTES[t];
  const pings = ["SMS envoyé à Julie", "Julie laisse 5 étoiles", "SMS envoyé à Karim", "Karim laisse 5 étoiles", "Réponse écrite par l'IA", "Ta note vient de monter"];
  return (
    <div className="relative">
      <div className="flex justify-center text-[min(50vw,330px)] font-extrabold leading-[0.95] tracking-[-0.09em] [filter:drop-shadow(0_20px_50px_rgba(245,160,50,0.45))]">
        {["4", ",", String(Math.round((note % 1) * 10))].map((c, i) => (
          <motion.span key={i === 2 ? note : i} initial={i === 2 ? { y: 50, opacity: 0, filter: "blur(14px)" } : false} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }} transition={{ duration: 0.6, ease: EASE }} className="bg-[linear-gradient(to_bottom,#fff3d6,#f5b544_60%,#c9741a)] bg-clip-text pb-[0.12em] pr-[0.09em] text-transparent">
            {c}
          </motion.span>
        ))}
      </div>
      <StarRow value={note} className="mx-auto mt-1 max-w-[360px]" />
      <div className="mt-5 flex h-[50px] justify-center">
        <AnimatePresence mode="wait">
          <motion.span key={Math.min(t, 5)} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.25 }} className="flex h-full items-center gap-2.5 rounded-full border border-white/20 bg-white/10 px-5 text-[16px] font-semibold backdrop-blur-md">
            {t % 2 ? <Star className="size-5 fill-[#f5b544] text-[#f5b544]" /> : <MessageSquare className="size-5 text-[#f5b544]" />}
            {pings[Math.min(t, 5)]}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

const SHOPS = ["Pains & Co", "La Mie Dorée", "Fournil du Pont", "Maison Levain"];

function AvisBoost({ price, url }: Props) {
  const display = "font-extrabold tracking-[-0.05em]";
  const A = night({ bg: "#120c08", ink: "#fff6e8", accent: "#f5b544", on: "#2a1a0e", glow: "rgba(214,126,34,.24)", display, r: 28 });
  const B = day({ bg: "#fbf1e1", ink: "#2a1a0e", muted: "#6f5842", accent: "#a85a0c", glow: "rgba(245,181,68,.38)", display, r: 28 });
  return (
    <div className={bricolage.className}>
      <Act t={A}>
        <div className={HERO}>
          <Photo src="avis-croissant" pos="58% 60%" fade="bottom" eager scrim="rgba(18,12,8,.7),rgba(18,12,8,.25) 45%,rgba(18,12,8,.92) 85%" />
          <Wrap className="relative flex items-center justify-between py-4">
            <LogoAvis />
            <Cta className="!min-h-[42px] rounded-full border border-white/25 bg-white/10 !px-4 !text-[14px] backdrop-blur-md">Démarrer</Cta>
          </Wrap>
          <Wrap className="relative grid flex-1 content-between gap-6 pb-5 lg:grid-cols-2 lg:content-center lg:items-center">
            <div className="lg:order-2">
              <RatingHero />
            </div>
            <div>
              <h1 className="text-[46px] font-extrabold leading-[0.96] tracking-[-0.05em] sm:text-[88px]">
                <Words>Tes clients t&apos;adorent. Fais-le savoir.</Words>
              </h1>
              <p className="mt-3 max-w-md text-[18px] leading-snug text-white/80">Un SMS après chaque visite, et les avis Google arrivent.</p>
              <Cta className="mt-6 w-full rounded-full bg-[linear-gradient(to_bottom,#ffd27a,#ee9f2b)] text-[#2a1a0e] sm:w-auto">
                Lancer mes avis <ArrowRight className="size-5" />
              </Cta>
              <p className="mt-3 text-center text-[13px] text-white/60 sm:text-left">Exemple de progression</p>
            </div>
          </Wrap>
        </div>
        <Marquee items={["Boulangeries", "Garages", "Restaurants", "Fleuristes", "Instituts", "Cavistes"]} className="text-[28px] font-bold tracking-[-0.04em]" />
        <Show title="Un SMS," em="au bon moment." text="Il part après la visite, quand le souvenir est encore frais." demo={<Chat msgs={[[false, "Merci pour ta visite au Fournil ! 30 secondes pour nous laisser un avis ?"], [false, "avis.link/fournil"], [true, "Avec plaisir, c'était délicieux !"], [false, "Merci Julie, à très vite."]]} />} />
        <Show flip title="L'IA répond" em="pendant que tu sers." text="Elle écrit, tu relis. Même un avis difficile reçoit une réponse posée." demo={<Pick options={[["Avis 5 étoiles", "Merci beaucoup ! La fournée de dimanche sort à 7 h 30, on vous en garde deux bien dorés."], ["Avis négatif", "Bonjour, vous avez raison, samedi nous étions débordés. Une deuxième caisse ouvre dès cette semaine. On espère vous revoir."]]} />} />
      </Act>

      <Scene steps={5} ms={1300} tall>
        {(s) => (
          <Bridge from={A} to={B} photo="avis-shop" pos="66% 50%" light={[0.12, 0.2, 0.3, 0.42, 0.56][s]} tall>
            <Wrap className="absolute inset-x-0 top-[21%] text-[#fff6e8] lg:grid lg:grid-cols-2 lg:items-center lg:gap-x-16">
              <h2 className="text-[46px] font-extrabold leading-[0.96] tracking-[-0.05em] sm:text-[80px]">Chaque avis te rend plus visible.</h2>
              <ul className="relative mt-9 h-[380px] max-w-xl lg:mt-0 lg:max-w-none">
                {[...SHOPS, "Ta boulangerie"].map((n, k) => {
                  const me = k === 4;
                  const rank = me ? 4 - s : k + (k >= 4 - s ? 1 : 0);
                  return (
                    <motion.li key={n} initial={false} animate={{ y: rank * 76, scale: me ? 1.03 : 1 }} transition={{ type: "spring", stiffness: 130, damping: 20 }} className={`absolute inset-x-0 top-0 flex h-[66px] items-center gap-4 rounded-[20px] px-5 ${me ? "z-10 bg-[linear-gradient(to_bottom,#ffd98c,#f0a63a)] text-[#2a1a0e] shadow-[0_24px_70px_-10px_rgba(245,160,50,0.7)]" : "border border-white/15 bg-[#1b120c]/75 backdrop-blur-md"}`}>
                      <b className="w-7 text-[26px] tabular-nums">{rank + 1}</b>
                      <span className={me ? "text-[21px] font-extrabold tracking-[-0.03em]" : "text-[17px]"}>{n}</span>
                      <span className="ml-auto flex items-center gap-1 text-[17px] font-bold">
                        {(me ? [4.1, 4.3, 4.5, 4.7, 4.8][s] : [4.7, 4.6, 4.4, 4.2][k]).toLocaleString("fr-FR")}
                        <Star className="size-4 fill-current" />
                      </span>
                    </motion.li>
                  );
                })}
              </ul>
              <p className="mt-4 text-[14px] [text-shadow:0_1px_12px_#000] lg:col-start-2">Exemple. Google décide du classement, les avis y contribuent.</p>
            </Wrap>
          </Bridge>
        )}
      </Scene>

      <Act t={B}>
        <Steps title="En place" em="avant midi." steps={[["Connecte ta fiche Google", "Ta note et tes avis existants arrivent dans ton tableau."], ["Ajoute tes clients du jour", "Un numéro, ou un QR code posé au comptoir."], ["Regarde les avis tomber", "Le SMS part après la visite. L'IA prépare la réponse."]]} />
        <BeforeAfter title="Du silence" em="aux étoiles." photo="avis-shelf" before={["Les clients contents repartent sans rien dire", "Seuls les mécontents écrivent", "Tes réponses attendent des semaines"]} after={["Chaque client reçoit une invitation", "Ta fiche raconte la vraie histoire", "Chaque avis a sa réponse"]} />
        <Show title="Ta progression," em="noir sur blanc." text="Le nombre d'avis, ta note et les mots qui reviennent le plus." demo={<Bars note="Exemple d'avis reçus par mois" data={[["Jan", 3], ["Fév", 8], ["Mar", 14], ["Avr", 19], ["Mai", 27], ["Juin", 34]]} />} />
        <Calc title="Combien d'avis tu laisses filer ?" label={(n) => `${n} clients par jour`} min={5} max={100} start={30} compute={(n) => n * 26 * 0.1} unit="avis possibles chaque mois" note="Hypothèse : 1 client sur 10 laisse un avis, 26 jours d'ouverture." />
        <PriceGlow>
          <div className="flex flex-col items-center text-center">
            <motion.div initial={{ rotate: -50, scale: 0.6, opacity: 0 }} whileInView={{ rotate: -6, scale: 1, opacity: 1 }} viewport={{ once: true, amount: 0.4 }} transition={{ type: "spring", stiffness: 70, damping: 14 }} className="flex aspect-square w-[310px] flex-col items-center justify-center rounded-full bg-[radial-gradient(circle_at_32%_22%,#ffe9b8,#f5b544_45%,#c06f14)] text-[#2a1a0e] shadow-[0_60px_110px_-30px_rgba(168,90,12,0.8),inset_0_0_0_10px_rgba(255,255,255,0.28)] sm:w-[400px]">
              <span className="text-[112px] font-extrabold leading-[0.85] tracking-[-0.07em]">{price} €</span>
              <span className="mt-3 text-[20px] font-semibold">par mois, SMS inclus</span>
            </motion.div>
            <ul className="mt-10 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[17px] font-semibold">
              {["Réponses IA", "Alerte avis négatif", "Sans engagement"].map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <Check className="size-5" strokeWidth={3} /> {x}
                </li>
              ))}
            </ul>
            <button type="button" className="mt-8 min-h-[58px] w-full max-w-sm rounded-full bg-[#2a1a0e] text-[18px] font-bold text-white">
              Lancer mes avis
            </button>
          </div>
        </PriceGlow>
        <Questions
          items={[
            { q: "C'est autorisé par Google ?", a: "Oui. Demander un avis à tous ses clients est autorisé. Trier les clients ou les récompenser ne l'est pas : on ne fait ni l'un ni l'autre." },
            { q: "Je dois installer quelque chose ?", a: "Non, tout se passe dans ton navigateur, sur ordinateur ou sur téléphone." },
            { q: "Et si j'ai plusieurs boutiques ?", a: "Chaque établissement a sa fiche, son tableau de bord et son abonnement." },
            { q: "Je peux relire les réponses de l'IA ?", a: "Oui. Tu choisis : validation avant publication, ou envoi automatique." },
            { q: "Ma place dans Google est garantie ?", a: "Non, personne ne peut la garantir. Google décide, et les avis font partie des critères." },
            { q: "Mes clients reçoivent beaucoup de SMS ?", a: "Un seul après leur visite. Ils peuvent se désinscrire à tout moment." },
          ]}
        />
        <Final photo="avis-shelf" title="Ta prochaine étoile t'attend." cta="Lancer mes avis" />
        <Footer name="AvisBoost" url={url} logo={<LogoAvis />} line={B.line} muted={B.muted} tagline="Plus d'avis Google pour les commerces de quartier." />
      </Act>
    </div>
  );
}

/* ───────────────────────── 3. AgendaCoiff: the lights go down, the day fills up, the morning opens ───────────────────────── */

const NIGHT = [
  { h: "22:58", n: "Inès", s: "Balayage", d: "mardi, 10 h" },
  { h: "23:47", n: "Mehdi", s: "Coupe + barbe", d: "mardi, 14 h" },
  { h: "00:26", n: "Clara", s: "Brushing", d: "mercredi, 9 h" },
];

function NightHero() {
  const t = useTick(6, 1500);
  const shown = Math.min(t, 3);
  const time = shown === 0 ? "22:31" : NIGHT[shown - 1].h;
  return (
    <div>
      <div className={`${fraunces.className} flex justify-center text-[min(31vw,200px)] leading-none tracking-[-0.06em] text-[#ffe1e6] tabular-nums [text-shadow:0_0_60px_rgba(255,140,160,0.7)]`}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={time} initial={{ opacity: 0, filter: "blur(18px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0, filter: "blur(18px)" }} transition={{ duration: 0.7 }}>
            {time}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="mx-auto mt-5 flex h-[240px] max-w-[440px] flex-col gap-2.5">
        <AnimatePresence>
          {NIGHT.slice(0, shown).map((b) => (
            <motion.div key={b.n} initial={{ opacity: 0, y: 50, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease: EASE }} className="flex items-center gap-3.5 rounded-[22px] border border-white/20 bg-[#2a0f1b]/60 p-3.5 backdrop-blur-xl">
              <span className={`${fraunces.className} flex size-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(to_bottom,#ffc4cf,#ee7f97)] text-[21px] text-[#2a0613]`}>{b.n[0]}</span>
              <span className="text-[16px] leading-tight">
                <b>{b.n}</b> a réservé
                <br />
                <span className="text-white/75">
                  {b.s}, {b.d}
                </span>
              </span>
              <Check className="ml-auto size-5 text-[#ff9db0]" strokeWidth={3} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

const DAY = [
  ["9 h", "Clara", "Brushing"],
  ["10 h", "Inès", "Balayage"],
  ["12 h", "Noé", "Coupe"],
  ["14 h", "Mehdi", "Coupe + barbe"],
  ["15 h", "Lou", "Couleur"],
  ["17 h", "Sami", "Barbe"],
] as const;

function AgendaCoiff({ price, url }: Props) {
  const display = `${fraunces.className} tracking-[-0.045em]`;
  const A = night({ bg: "#14070d", ink: "#fff3f1", accent: "#ff9db0", on: "#2a0613", glow: "rgba(170,40,80,.30)", display, r: 28 });
  const B = day({ bg: "#fbefee", ink: "#3b0d1c", muted: "#7c4a56", accent: "#a9304f", glow: "rgba(255,170,185,.45)", display, r: 28 });
  return (
    <div>
      <Act t={A}>
        <div className={HERO}>
          <Photo src="coiff-night" pos="52% 50%" fade="bottom" eager scrim="rgba(20,7,13,.82),rgba(20,7,13,.45) 40%,rgba(20,7,13,.8) 80%" />
          <Wrap className="relative flex items-center justify-between py-4">
            <LogoAgenda />
            <Cta className="!min-h-[42px] rounded-full border border-white/25 bg-white/10 !px-4 !text-[14px] backdrop-blur-md">Essayer</Cta>
          </Wrap>
          <Wrap className="relative grid flex-1 content-evenly gap-5 pb-7 lg:grid-cols-2 lg:items-center">
            <div>
              <h1 className={`${fraunces.className} text-[52px] leading-[0.98] tracking-[-0.045em] sm:text-[92px]`}>
                <Words em="Il se remplit.">Le salon est fermé.</Words>
              </h1>
              <Cta className="mt-7 rounded-full bg-[#ff9db0] text-[#2a0613] max-lg:!hidden">
                Ouvrir mon agenda <ArrowRight className="size-5" />
              </Cta>
            </div>
            <NightHero />
            <Cta className="w-full rounded-full bg-[#ff9db0] text-[#2a0613] lg:!hidden">
              Ouvrir mon agenda <ArrowRight className="size-5" />
            </Cta>
          </Wrap>
        </div>
        <Marquee items={["Coiffeurs", "Barbiers", "Coloristes", "Instituts", "Ongleries"]} className={`${fraunces.className} text-[30px] italic`} />
        <Show title="Trente secondes," em="c'est réservé." text="Prestation, jour, prénom. Tes clients réservent sans créer de compte. Essaie." demo={<Pick options={[["Coupe", "Jeudi à 14 h avec Léa. 45 minutes, 32 €. Acompte de 10 €. C'est noté !"], ["Balayage", "Mardi à 10 h avec Sam. 2 h 30, 95 €. Acompte de 25 €. C'est noté !"], ["Barbe", "Ce soir à 18 h 30 avec Léa. 20 minutes, 18 €. Sans acompte. À tout à l'heure !"]]} />} />
      </Act>

      <Scene steps={7} ms={950} tall>
        {(s) => (
          <Bridge from={A} to={B} photo="coiff-day" pos="47% 50%" light={[0.06, 0.14, 0.24, 0.36, 0.5, 0.7, 1][s]} tall>
            <motion.div initial={false} animate={{ color: s < 6 ? "#fff3f1" : "#3b0d1c" }} transition={{ duration: 1.2 }} className="absolute inset-x-0 top-[20%]">
              <Wrap className="flex flex-col gap-8 lg:grid lg:grid-cols-2 lg:items-center">
                <motion.h2 key={s < 6 ? "n" : "j"} initial={{ opacity: 0, filter: "blur(12px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ duration: 0.9 }} className={`${fraunces.className} min-h-[138px] text-[46px] leading-[1] tracking-[-0.045em] sm:text-[80px]`}>
                  {s < 6 ? "Pendant que tu dors, ta journée se construit." : "9 h. Tu ouvres. C'est complet."}
                </motion.h2>
                <div className="flex w-full flex-col gap-2">
                  {DAY.map(([h, n, srv], i) => (
                    <div key={h} className="flex h-[58px] items-center gap-3">
                      <span className="w-11 shrink-0 text-[15px] tabular-nums">{h}</span>
                      <div className="relative h-full flex-1 rounded-[18px] border border-dashed border-current/25">
                        <motion.div initial={false} animate={i < s ? { opacity: 1, clipPath: "inset(0 0% 0 0 round 18px)" } : { opacity: 0, clipPath: "inset(0 100% 0 0 round 18px)" }} transition={{ duration: 0.8, ease: EASE }} className="absolute -inset-px flex items-center justify-between px-5 text-[17px] text-white" style={{ background: `linear-gradient(100deg, #7d1c3a, #d4577a ${60 + i * 8}%, #ee8ba1)` }}>
                          <b>{n}</b>
                          <span>{srv}</span>
                        </motion.div>
                      </div>
                    </div>
                  ))}
                </div>
              </Wrap>
            </motion.div>
          </Bridge>
        )}
      </Scene>

      <Act t={B}>
        <section className={PAD}>
          <Wrap className="space-y-16 sm:space-y-24">
            {[
              ["Un acompte à la réservation,", "et les lapins disparaissent."],
              ["Un SMS la veille,", "et personne n'oublie."],
              ["Un lien sur Instagram,", "et ton téléphone se tait."],
            ].map(([a, b], i) => (
              <H2 key={a} em={b} className={i === 1 ? "lg:text-right" : ""}>
                {a}
              </H2>
            ))}
          </Wrap>
        </section>
        <Show title="Le rappel part" em="avant l'oubli." text="La veille, puis le matin même. Ton client confirme ou déplace d'un geste." demo={<Chat msgs={[[false, "Bonjour Inès, on vous attend demain à 10 h pour votre balayage."], [true, "Je peux décaler à 11 h ?"], [false, "C'est fait : mardi, 11 h. À demain !"], [true, "Parfait, merci !"]]} />} />
        <Show flip title="Toute l'équipe," em="un seul agenda." text="Chacun ses horaires, ses pauses et ses congés. Rien ne se chevauche." demo={<Rows rows={[["Léa, coupe et barbe", "9 h à 18 h, pause à 13 h"], ["Sam, coloriste", "Mardi au samedi"], ["Nora, apprentie", "Shampooings et brushings"], ["Fermeture annuelle", "Bloquée du 1er au 15 août"]]} />} />
        <BeforeAfter title="Le téléphone" em="se tait enfin." photo="coiff-day" pos="47% 50%" before={["Il sonne au milieu de chaque coupe", "Un carnet raturé que toi seul comprends", "Des fauteuils vides sans prévenir"]} after={["Les clients réservent en ligne, même la nuit", "Un agenda clair pour toute l'équipe", "Un acompte qui protège ton temps"]} />
        <Calc title="Ce que te coûtent les lapins." label={(n) => `${n} rendez-vous manqués par semaine`} min={1} max={12} start={3} compute={(n) => n * 35 * 4} unit="euros perdus chaque mois" note="Calcul : 35 € par rendez-vous, 4 semaines." />
        <PriceGlow>
          <Reveal className="mx-auto max-w-md">
            <div className="rounded-[32px] bg-[linear-gradient(150deg,#7d1c3a,#3b0d1c)] text-[#fff3f1] shadow-[0_60px_120px_-40px_rgba(125,28,58,0.9)]">
              <div className="p-8">
                <p className="text-[17px]">Ton prochain rendez-vous</p>
                <p className={`${fraunces.className} mt-2 text-[96px] leading-none tracking-[-0.06em]`}>{price} €</p>
                <p className="mt-1 text-[17px] text-white/75">par mois pour tout le salon</p>
              </div>
              <div className="border-t-2 border-dashed border-white/25" />
              <div className="p-8">
                <ul className="space-y-3 text-[17px]">
                  {["Rendez-vous illimités", "Rappels SMS inclus", "Acompte en ligne", "Jusqu'à 5 coiffeurs"].map((x) => (
                    <li key={x} className="flex items-center gap-3">
                      <Check className="size-5 text-[#ff9db0]" strokeWidth={3} /> {x}
                    </li>
                  ))}
                </ul>
                <button type="button" className="mt-7 min-h-[56px] w-full rounded-full bg-[#ff9db0] text-[17px] font-bold text-[#2a0613]">
                  Essayer 14 jours offerts
                </button>
              </div>
            </div>
          </Reveal>
        </PriceGlow>
        <Questions
          items={[
            { q: "Mes clients doivent créer un compte ?", a: "Non. Un prénom et un numéro de téléphone suffisent pour réserver." },
            { q: "Je peux bloquer des créneaux ?", a: "Oui : pauses, congés, jours fériés, en un geste depuis ton téléphone." },
            { q: "L'acompte est obligatoire ?", a: "C'est toi qui décides, prestation par prestation." },
            { q: "Je peux garder mes habitués par téléphone ?", a: "Bien sûr. Tu ajoutes leur rendez-vous toi-même, le créneau se ferme en ligne." },
            { q: "Un client peut annuler ?", a: "Oui, jusqu'au délai que tu fixes. Le créneau redevient libre aussitôt." },
            { q: "Ça marche si je travaille seul ?", a: "Oui, c'est le même prix, et tout se gère depuis ton téléphone." },
          ]}
        />
        <Final photo="coiff-night" pos="52% 50%" title="Ce soir, laisse-le se remplir." cta="Ouvrir mon agenda" />
        <Footer name="AgendaCoiff" url={url} logo={<LogoAgenda />} line={B.line} muted={B.muted} tagline="L'agenda en ligne des coiffeurs et des barbiers." />
      </Act>
    </div>
  );
}

/* ───────────────────────── 4. MenuFlash: one evening in a dark dining room ───────────────────────── */

const DISHES = ["plat-salade", "plat-risotto", "plat-tarte"];
const LANGS = [
  { w: "français", t: "La carte", d: ["Salade de saison", "Risotto aux herbes", "Tarte au citron"] },
  { w: "anglais", t: "The menu", d: ["Seasonal salad", "Herb risotto", "Lemon tart"] },
  { w: "espagnol", t: "La carta", d: ["Ensalada de temporada", "Risotto a las hierbas", "Tarta de limón"] },
  { w: "japonais", t: "メニュー", d: ["季節のサラダ", "ハーブのリゾット", "レモンタルト"] },
  { w: "allemand", t: "Die Karte", d: ["Saisonsalat", "Kräuterrisotto", "Zitronentarte"] },
];
const PRICES_MENU = [12, 19, 9];

function Dish({ k, className = "" }: { k: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/images/lp/${DISHES[k]}.webp`} alt="" loading="lazy" className={`rounded-full object-cover ${className}`} />;
}

function MenuHero({ i }: { i: number }) {
  const l = LANGS[i];
  return (
    <div className="mx-auto w-full max-w-[460px] rounded-[34px] border border-white/20 bg-[#1a120c]/60 p-5 shadow-[0_50px_100px_-30px_#000] backdrop-blur-xl">
      <div className="flex h-[52px] items-center justify-between overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={l.t} initial={{ opacity: 0, filter: "blur(14px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0, filter: "blur(14px)" }} transition={{ duration: 0.6 }} className="text-[36px] font-bold tracking-[-0.05em]">
            {l.t}
          </motion.span>
        </AnimatePresence>
        <Globe className="size-6 text-[#ffab5c]" />
      </div>
      {l.d.map((name, k) => (
        <div key={k} className="flex items-center gap-4 border-t border-white/15 py-3">
          <Dish k={k} className="size-[64px] shrink-0 shadow-[0_10px_24px_-6px_#000]" />
          <span className="relative h-[46px] flex-1">
            <AnimatePresence initial={false}>
              <motion.span key={name} initial={{ opacity: 0, x: 18, filter: "blur(8px)" }} animate={{ opacity: 1, x: 0, filter: "blur(0px)" }} exit={{ opacity: 0, x: -18, filter: "blur(8px)" }} transition={{ duration: 0.5, delay: k * 0.09, ease: EASE }} className="absolute inset-0 flex items-center text-[18px] font-medium leading-tight">
                {name}
              </motion.span>
            </AnimatePresence>
          </span>
          <b className="text-[18px] tabular-nums">{PRICES_MENU[k]} €</b>
        </div>
      ))}
    </div>
  );
}

const QR_CELLS = (() => {
  const out: [number, number][] = [];
  const finder = (x: number, y: number) => (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) if (!finder(x, y) && !(x > 7 && x < 13 && y > 7 && y < 13) && (x * 7 + y * 13 + x * y * 3) % 5 < 2) out.push([x, y]);
  return out;
})();

function QrArt() {
  return (
    <svg viewBox="-1.5 -1.5 24 24" className="size-full drop-shadow-[0_0_70px_rgba(255,155,61,0.45)]" aria-hidden>
      <rect x="-1.5" y="-1.5" width="24" height="24" rx="2.4" fill="#fff3e2" />
      {QR_CELLS.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill="#1a120c" />
      ))}
      {[[0, 0], [14, 0], [0, 14]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <rect x={x + 0.5} y={y + 0.5} width="6" height="6" rx="1" fill="none" stroke="#1a120c" />
          <rect x={x + 2} y={y + 2} width="3" height="3" rx="0.5" fill="#1a120c" />
        </g>
      ))}
      <circle cx="10.5" cy="10.5" r="2.5" fill="#ff9b3d" />
    </svg>
  );
}

/** The centre of the code opens like an iris onto the plate. */
function QrZoom({ p }: { p: MotionValue<number> }) {
  const scale = useTransform(p, [0, 0.35, 0.6], [1, 1.08, 2.4]);
  const before = useTransform(p, [0.28, 0.42], [1, 0]);
  const fade = useTransform(p, [0.4, 0.6], [1, 0]);
  const clipPath = useTransform(p, (v) => `circle(${v < 0.34 ? 0 : 26 + Math.pow((v - 0.34) / 0.34, 2) * 900}px at 50% 50%)`);
  const after = useTransform(p, [0.62, 0.85], [0, 1]);
  const lift = useTransform(p, [0.62, 0.9], [50, 0]);
  const zoom = useTransform(p, [0.34, 1], [1.5, 1.05]);
  return (
    <>
      <motion.h2 style={{ opacity: before }} className="absolute inset-x-0 bottom-[calc(50%+165px)] px-5 text-center text-[58px] font-bold leading-[0.92] tracking-[-0.06em] sm:text-[110px]">
        Il scanne.
      </motion.h2>
      <motion.div style={{ scale, opacity: fade }} className="absolute left-1/2 top-1/2 -ml-[125px] -mt-[125px] size-[250px]">
        <QrArt />
      </motion.div>
      <motion.div style={{ clipPath, maskImage: FADES.both, WebkitMaskImage: FADES.both }} className="absolute inset-0">
        { }
        <motion.img src="/images/lp/menu-dessert.webp" alt="" className="size-full object-cover" style={{ scale: zoom, objectPosition: "47% 50%" }} />
      </motion.div>
      <motion.div style={{ opacity: after, y: lift }} className="absolute inset-x-0 top-[9%] px-5 text-center">
        <h2 className="text-[58px] font-bold leading-[0.92] tracking-[-0.06em] [text-shadow:0_4px_40px_#000] sm:text-[120px]">Et la faim arrive.</h2>
      </motion.div>
      <motion.p style={{ opacity: after }} className="absolute inset-x-0 bottom-[7%] mx-auto max-w-sm px-5 text-center text-[19px] leading-snug [text-shadow:0_2px_20px_#000]">
        La carte s&apos;ouvre dans la langue du téléphone. Rien à télécharger.
      </motion.p>
    </>
  );
}

function SoldOut() {
  const [off, setOff] = useState(false);
  return (
    <div className="mx-auto w-full max-w-md p-7" style={useCard()}>
      <motion.div initial={false} animate={{ filter: off ? "grayscale(1) brightness(.5)" : "grayscale(0) brightness(1)", rotate: off ? 0 : 90 }} transition={{ duration: 1, ease: EASE }} className="mx-auto w-fit rounded-full shadow-[0_40px_80px_-20px_#000]">
        <Dish k={0} className="size-[250px]" />
      </motion.div>
      <div className="mt-7 flex items-center justify-between gap-4">
        <span>
          <b className={`block text-[22px] tracking-[-0.03em] ${off ? "line-through" : ""}`}>Salade de saison</b>
          <span className="text-[17px] text-white/70">{off ? "Retirée de toutes les tables" : "Au menu ce soir"}</span>
        </span>
        <button type="button" role="switch" aria-checked={!off} aria-label="Salade disponible" onClick={() => setOff((v) => !v)} className={`flex h-11 w-[76px] shrink-0 items-center rounded-full p-1 transition-colors duration-500 ${off ? "justify-start bg-white/20" : "justify-end bg-[#ff9b3d]"}`}>
          <motion.span layout className="size-9 rounded-full bg-white shadow" />
        </button>
      </div>
    </div>
  );
}

function MenuFlash({ price, url }: Props) {
  const i = useTick(LANGS.length, 2100);
  const A = night({ bg: "#0f0a07", ink: "#fff3e2", accent: "#ffab5c", on: "#1a120c", glow: "rgba(200,100,30,.22)", display: "font-bold tracking-[-0.06em]", r: 20 });
  return (
    <div className={spaceGrotesk.className}>
      <Act t={A}>
        <div className={HERO}>
          <Photo src="menu-room" pos="42% 50%" fade="bottom" eager scrim="rgba(15,10,7,.72),rgba(15,10,7,.4) 40%,rgba(15,10,7,.75) 80%" />
          <Wrap className="relative flex items-center justify-between py-4">
            <LogoMenu />
            <Cta className="!min-h-[42px] rounded-full border border-white/25 bg-white/10 !px-4 !text-[14px] backdrop-blur-md">Essayer</Cta>
          </Wrap>
          <Wrap className="relative grid flex-1 content-evenly gap-6 pb-6 lg:grid-cols-2 lg:items-center">
            <div>
              <h1 className="text-[56px] font-bold leading-[0.92] tracking-[-0.065em] sm:text-[108px]">
                Ta carte parle
                <span className="relative block h-[1.15em]">
                  <AnimatePresence initial={false}>
                    <motion.span key={i} initial={{ opacity: 0, y: 26, filter: "blur(14px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -26, filter: "blur(14px)" }} transition={{ duration: 0.6, ease: EASE }} className="absolute inset-x-0 text-[#ffab5c]">
                      {LANGS[i].w}.
                    </motion.span>
                  </AnimatePresence>
                </span>
              </h1>
              <p className="mt-2 max-w-sm text-[18px] leading-snug text-white/85">Un QR code sur la table. Douze langues dans l&apos;assiette.</p>
            </div>
            <MenuHero i={i} />
            <Cta className="w-full rounded-[18px] bg-[linear-gradient(to_bottom,#ffc284,#ff9b3d)] text-[#1a120c] lg:w-fit">
              Traduire ma carte <ArrowRight className="size-5" />
            </Cta>
          </Wrap>
        </div>
        <Marquee items={["Français", "English", "Español", "Deutsch", "日本語", "Italiano", "Português", "العربية"]} className="text-[30px] font-bold tracking-[-0.04em]" />
        <Scene steps={2}>{(_, p) => <QrZoom p={p} />}</Scene>
        <Steps title="Photo. QR." em="Service." steps={[["Envoie une photo de ta carte", "On lit les plats, les prix, et on met tout en page."], ["Pose le QR sur les tables", "Imprimé sur un chevalet, en vitrine ou sur l'addition."], ["Change quand tu veux", "Chaque modification est en ligne immédiatement."]]} />
        <Show title="Plus de salade ?" em="Un geste." text="Prix, plat du jour, rupture : tu changes en plein service, toutes les tables suivent. Essaie le bouton." demo={<SoldOut />} />
        <Show flip title="Douze façons" em="de donner faim." text="Pas du mot à mot : une traduction pensée pour la cuisine. Change de langue." demo={<Pick options={[["Français", "Risotto crémeux aux herbes, copeaux de parmesan, huile de noisette."], ["English", "Creamy herb risotto, shaved parmesan, hazelnut oil."], ["Español", "Risotto cremoso a las hierbas, lascas de parmesano, aceite de avellana."], ["Deutsch", "Cremiges Kräuterrisotto, gehobelter Parmesan, Haselnussöl."]]} />} />
        <BeforeAfter title="Range" em="l'imprimante." photo="menu-table" pos="42% 50%" before={["Une réimpression à chaque nouveau prix", "Des mimes pour expliquer le boudin", "« Désolé, il n'y en a plus »"]} after={["Le prix change en deux secondes", "Chacun lit la carte dans sa langue", "Le plat épuisé disparaît tout seul"]} />
        <Show title="Les allergènes," em="sans la question gênante." text="Affichés plat par plat, dans la langue du client." demo={<Rows rows={[["Salade de saison", "Contient : lait, fruits à coque"], ["Risotto aux herbes", "Contient : lait, fruits à coque"], ["Tarte au citron", "Contient : gluten, œuf, lait"]]} />} />
        <Calc title="Le prix du papier." label={(n) => `${n} changements de carte par an`} min={1} max={24} start={6} compute={(n) => n * 120} unit="euros d'impression évités par an" note="Hypothèse : 120 € par réimpression." />
        <PriceGlow>
          <Reveal className="mx-auto max-w-md">
            <div className="rotate-1 bg-[linear-gradient(160deg,#fff6e9,#f3dcc0)] p-8 text-[#1a120c] shadow-[0_70px_120px_-30px_#000]">
              <h2 className="text-center text-[44px] font-bold tracking-[-0.06em]">L&apos;addition</h2>
              <ul className="mt-6 text-[18px]">
                {["12 langues", "QR codes illimités", "Mises à jour en direct", "Allergènes affichés"].map((x) => (
                  <li key={x} className="flex items-baseline gap-2 py-2.5">
                    {x} <span className="flex-1 border-b-2 border-dotted border-[#1a120c]/25" /> inclus
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-end justify-between border-t-[3px] border-[#1a120c] pt-5">
                <span className="text-[20px] font-bold">Par mois</span>
                <span className="text-[84px] font-bold leading-[0.8] tracking-[-0.07em]">{price} €</span>
              </div>
              <button type="button" className="mt-9 min-h-[58px] w-full rounded-[16px] bg-[#1a120c] text-[18px] font-bold text-[#fff3e2]">
                Créer mon menu
              </button>
              <p className="mt-3 text-center text-[15px]">Sans engagement</p>
            </div>
          </Reveal>
        </PriceGlow>
        <Questions
          items={[
            { q: "Mes clients doivent télécharger une appli ?", a: "Non. Ils scannent le QR code avec l'appareil photo et la carte s'ouvre." },
            { q: "La traduction est fiable ?", a: "Elle est faite pour la cuisine, et tu peux corriger n'importe quel plat dans n'importe quelle langue." },
            { q: "Je garde ma carte papier ?", a: "Si tu veux : les deux vont très bien ensemble." },
            { q: "Je peux mettre mes propres photos ?", a: "Oui, plat par plat. Sans photo, la carte reste belle aussi." },
            { q: "Ça marche pour plusieurs restaurants ?", a: "Oui, chaque adresse a sa carte, ses QR codes et son abonnement." },
            { q: "Et si le wifi est mauvais ?", a: "La carte est très légère : elle s'ouvre avec une simple connexion mobile." },
          ]}
        />
        <Final photo="menu-table" pos="42% 50%" title="À table, tout le monde." cta="Traduire ma carte" />
        <Footer name="MenuFlash" url={url} logo={<LogoMenu />} line={A.line} muted={A.muted} tagline="La carte de ton restaurant, dans la langue de chaque client." />
      </Act>
    </div>
  );
}

/* ───────────────────────── 5. CoachPlan: black, one lime light ───────────────────────── */

const SESSION = [
  ["Squat", "4 × 8", "60 kg"],
  ["Développé couché", "4 × 10", "45 kg"],
  ["Rowing haltère", "3 × 12", "18 kg"],
  ["Gainage", "3 × 45 s", ""],
];

function CoachHero() {
  const t = useTick(7, 1000);
  const done = Math.min(t, 4);
  return (
    <div className="mx-auto w-full max-w-[460px]">
      <div className="flex items-end justify-between">
        <span className="text-[17px] text-white/80">Séance de Sarah</span>
        <motion.b key={done} initial={{ opacity: 0, filter: "blur(10px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ duration: 0.5 }} className="text-[64px] font-black italic leading-[0.85] tracking-[-0.06em] text-[#c6ff3d] [text-shadow:0_0_50px_rgba(198,255,61,0.55)]">
          {done * 25}%
        </motion.b>
      </div>
      <span className="mt-4 block h-1.5 overflow-hidden rounded-full bg-white/15">
        <motion.span className="block h-full origin-left rounded-full bg-[#c6ff3d]" initial={false} animate={{ scaleX: done / 4 }} transition={{ duration: 0.8, ease: EASE }} />
      </span>
      <ul className="mt-4 space-y-2">
        {SESSION.map(([n, r, k], i) => {
          const ok = i < done;
          return (
            <li key={n} className="relative flex h-[50px] items-center gap-3 overflow-hidden rounded-[14px] border border-white/15 bg-black/45 px-4 text-[16px] backdrop-blur-md">
              <motion.span aria-hidden initial={false} animate={{ scaleX: ok ? 1 : 0 }} transition={{ duration: 0.7, ease: EASE }} className="absolute inset-0 origin-left bg-[linear-gradient(90deg,rgba(198,255,61,.5),rgba(198,255,61,.08))]" />
              <b className="relative flex-1">{n}</b>
              <span className="relative tabular-nums">{r}</span>
              <span className="relative w-12 text-right font-bold tabular-nums">{k}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const LOADS = [20, 60, 90, 110, 120];
const WEEKS = [1, 6, 14, 24, 36];

function CoachPlan({ price, url }: Props) {
  const A = night({ bg: "#08090a", accent: "#c6ff3d", on: "#08090a", glow: "rgba(150,200,40,.13)", display: "font-black uppercase italic tracking-[-0.05em] lg:!text-[62px]", r: 16 });
  return (
    <div className={archivo.className}>
      <Act t={A}>
        <div className={HERO}>
          <Photo src="coach-back" pos="68% 50%" fade="bottom" eager scrim="rgba(8,9,10,.5),rgba(8,9,10,.05) 40%,rgba(8,9,10,.85) 78%" />
          <Wrap className="relative flex items-center justify-between py-4">
            <LogoCoach />
            <Cta className="!min-h-[42px] rounded-full border border-white/25 bg-white/10 !px-4 !text-[14px] backdrop-blur-md">Essayer</Cta>
          </Wrap>
          <Wrap className="relative grid flex-1 content-between gap-6 pb-6 pt-3 lg:grid-cols-2 lg:content-center lg:items-center">
            <h1 className="text-[58px] font-black uppercase italic leading-[0.86] tracking-[-0.05em] [text-shadow:0_4px_40px_#000] sm:text-[112px] lg:text-[84px]">
              <Words em="L'IA écrit.">Tu coaches.</Words>
            </h1>
            <div className="space-y-6">
              <CoachHero />
              <Cta className="w-full rounded-full bg-[#c6ff3d] text-[#08090a]">
                Créer un programme <ArrowRight className="size-5" />
              </Cta>
            </div>
          </Wrap>
        </div>
        <Marquee items={["Musculation", "Course", "Yoga", "Boxe", "Mobilité", "Remise en forme"]} className="text-[30px] font-black uppercase italic tracking-[-0.03em]" />
        <section className={PAD}>
          <Wrap className="grid items-center gap-10 lg:grid-cols-2">
            <H2 em="Une semaine de séances.">Une phrase.</H2>
            <PromptToWeek />
          </Wrap>
        </section>

        <Scene steps={5} ms={1400} tall>
          {(s) => (
            <div className="relative min-h-[120svh]">
              <Photo src="coach-lift" pos="42% 50%" scrim="rgba(8,9,10,.45), rgba(8,9,10,.45)" />
              <Wrap className="absolute inset-x-0 top-[20%]">
                <h2 className="text-[48px] font-black uppercase italic leading-[0.9] tracking-[-0.05em] [text-shadow:0_4px_40px_#000] sm:text-[96px]">Chaque semaine, un peu plus lourd.</h2>
              </Wrap>
              <Wrap className="absolute inset-x-0 bottom-[20%]">
                <p className="text-[18px] font-semibold [text-shadow:0_1px_14px_#000]">Semaine {WEEKS[s]}, exemple de suivi</p>
                <motion.p key={s} initial={{ y: 30, opacity: 0, filter: "blur(16px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }} transition={{ duration: 0.8, ease: EASE }} className="whitespace-nowrap text-[min(37vw,300px)] short:text-[210px] font-black italic leading-[0.95] tracking-[-0.07em] text-[#c6ff3d] [text-shadow:0_0_90px_rgba(198,255,61,0.5)]">
                  {LOADS[s]}
                  <span className="text-[0.32em] tracking-[-0.03em]"> kg</span>
                </motion.p>
                <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-white/20">
                  <motion.span className="block h-full origin-left bg-[#c6ff3d]" initial={false} animate={{ scaleX: LOADS[s] / 120 }} transition={{ duration: 1, ease: EASE }} />
                </span>
              </Wrap>
            </div>
          )}
        </Scene>

        <Steps title="Nouveau client," em="programme envoyé." steps={[["Ajoute ton client", "Objectif, niveau, blessures, matériel. Une minute."], ["Valide la semaine", "L'IA propose, tu ajustes ce que tu veux."], ["Suis ses séances", "Charges, ressenti, régularité : tout remonte chez toi."]]} />
        <Show title="À chacun" em="son programme." text="Change l'objectif, la séance se réécrit." demo={<Pick options={[["Force", "Squat 5 × 5 à 80 %. Repos 3 minutes. Développé couché 5 × 5. Tirage lourd 4 × 6."], ["Perte de poids", "Circuit de 25 minutes : fentes, pompes, rameur, gainage. 40 s d'effort, 20 s de repos."], ["Reprise", "Mobilité 10 minutes. Squat au poids du corps 3 × 10. Marche rapide 20 minutes."]]} />} />
        <Show flip title="Ton client coche." em="Tu vois." text="Une séance ratée, une douleur, un record : tu réagis avant la prochaine." demo={<Chat msgs={[[true, "Séance finie. Genou un peu sensible sur les fentes."], [false, "Bien joué Sarah ! Je remplace les fentes par du hip thrust jeudi."], [true, "Top, merci coach"]]} />} />
        <BeforeAfter title="Lâche Excel." em="Prends les haltères." photo="coach-lift" pos="42% 50%" before={["Des programmes copiés le dimanche soir", "Des vocaux perdus sur WhatsApp", "Des paiements à réclamer un par un"]} after={["Une semaine complète en quelques minutes", "Chaque échange au bon endroit", "Des abonnements prélevés tout seuls"]} />
        <Calc title="Ton business, en chiffres." label={(n) => `${n} clients suivis en ligne`} min={1} max={60} start={15} compute={(n) => n * 60} unit="euros d'abonnements par mois" note="Simulation avec un suivi facturé 60 € par mois, hors charges." />
        <PriceGlow>
          <div className="flex flex-col items-center text-center">
            <motion.div initial="off" whileInView="on" viewport={{ once: true, amount: 0.3 }}>
              <motion.div variants={{ off: { x: -340, rotate: -300 }, on: { x: 0, rotate: 0 } }} transition={{ duration: 1.5, ease: EASE }} className="relative flex aspect-square w-[320px] items-center justify-center rounded-full bg-[conic-gradient(from_40deg,#17191a,#3c4142,#17191a_25%,#2c3031_50%,#141617_60%,#3c4142_80%,#17191a)] shadow-[0_60px_120px_-20px_#000,0_0_0_3px_rgba(198,255,61,0.6),0_0_80px_rgba(198,255,61,0.25)] sm:w-[420px]">
                <span className="absolute inset-5 rounded-full border border-white/10" />
                <span className="absolute inset-10 rounded-full border border-white/10 bg-[#0c0d0e]" />
                <span className="relative">
                  <b className="block text-[92px] font-black italic leading-[0.85] tracking-[-0.07em] text-[#c6ff3d] sm:text-[130px]">{price} €</b>
                  <span className="mt-3 block text-[16px]">
                    par mois,
                    <br />
                    clients illimités
                  </span>
                </span>
              </motion.div>
            </motion.div>
            <button type="button" className="mt-12 min-h-[58px] w-full max-w-sm rounded-full bg-[#c6ff3d] text-[18px] font-bold text-[#08090a]">
              Commencer gratuitement
            </button>
            <p className="mt-3 text-[16px]">Tes 3 premiers clients offerts</p>
          </div>
        </PriceGlow>
        <Questions
          items={[
            { q: "Mes clients doivent installer une appli ?", a: "Non : ils reçoivent un lien et retrouvent leurs séances directement sur leur téléphone." },
            { q: "Je garde la main sur les programmes ?", a: "Toujours. L'IA fait une proposition, c'est toi qui valides chaque séance." },
            { q: "Comment je suis payé ?", a: "Les abonnements de tes clients sont prélevés chaque mois et versés sur ton compte bancaire." },
            { q: "L'IA connaît mes exercices ?", a: "Tu ajoutes les tiens, avec tes consignes. Elle pioche dedans en priorité." },
            { q: "Je peux mettre mon logo ?", a: "Oui, tes clients voient ton nom, ton logo et tes couleurs." },
            { q: "Et si un client arrête ?", a: "Tu archives son dossier. L'historique reste, le prélèvement s'arrête." },
          ]}
        />
        <Final photo="coach-back" pos="68% 50%" title="Allez. Dernière série." cta="Créer un programme" />
        <Footer name="CoachPlan" url={url} logo={<LogoCoach />} line={A.line} muted={A.muted} tagline="Les programmes, le suivi et les paiements des coachs sportifs." />
      </Act>
    </div>
  );
}

function PromptToWeek() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.4 });
  const week = [["Lun", "Bas du corps", 90], ["Mar", "Repos", 30], ["Mer", "Haut du corps", 76], ["Jeu", "Cardio doux", 52], ["Ven", "Full body", 100]] as const;
  const card = useCard();
  return (
    <div ref={ref}>
      <p className="min-h-[96px] p-5 text-[19px] font-medium leading-snug" style={card}>
        {seen && <Typed text="Sarah, débutante, 3 séances par semaine, genou fragile." />}
      </p>
      <div className="mt-5 space-y-2.5">
        {week.map(([d, n, w], i) => (
          <div key={d} className="flex items-center gap-3">
            <span className="w-9 text-[15px] text-white/70">{d}</span>
            <span className="h-[50px] flex-1">
              <motion.span initial={{ width: "0%", opacity: 0 }} animate={seen ? { width: `${w}%`, opacity: 1 } : undefined} transition={{ delay: 1.7 + i * 0.14, duration: 0.9, ease: EASE }} className={`flex h-full items-center overflow-hidden whitespace-nowrap rounded-[12px] text-[17px] font-bold ${w > 40 ? "bg-[linear-gradient(90deg,#c6ff3d,#86b51e)] text-[#08090a]" : "bg-white/10"}`}>
                <span className="px-4">{n}</span>
              </motion.span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── 6. AnnonceImmo: a visit, from morning light to dusk ───────────────────────── */

const ROOM_TAGS = [
  { x: 36, y: 30, t: "Grande fenêtre", s: "Baigné de lumière," },
  { x: 68, y: 86, t: "Parquet", s: "parquet en chevrons," },
  { x: 66, y: 50, t: "Volumes ouverts", s: "tout en volumes :" },
];

function RoomHero() {
  const t = useTick(7, 1350);
  const n = Math.min(t, 3);
  return (
    <div className="mx-auto w-full max-w-[600px]">
      <div className="relative aspect-[400/310] overflow-hidden rounded-[22px] shadow-[0_50px_100px_-40px_rgba(60,35,15,0.7)]">
        { }
        <motion.img src="/images/lp/immo-room.webp" alt="" className="size-full object-cover" animate={{ scale: [1.02, 1.12] }} transition={{ duration: 9, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }} />
        {t < 4 && <motion.span key={t} initial={{ top: "-20%" }} animate={{ top: "110%" }} transition={{ duration: 1.3, ease: "linear" }} className="absolute inset-x-0 h-24 bg-[linear-gradient(to_bottom,transparent,rgba(255,255,255,.55))]" />}
        <AnimatePresence>
          {ROOM_TAGS.slice(0, n).map((g) => (
            <motion.span key={g.t} initial={{ scale: 0.6, opacity: 0, filter: "blur(8px)" }} animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: EASE }} className="absolute flex items-center gap-2 whitespace-nowrap rounded-full bg-[#122b2c]/85 px-3.5 py-2 text-[15px] font-semibold text-white" style={{ left: `${g.x}%`, top: `${g.y}%`, x: "-50%", y: "-50%" }}>
              <span className="size-2 rounded-full bg-[#f0c98a]" /> {g.t}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
      <p className={`${newsreader.className} mt-5 min-h-[96px] text-[27px] leading-[1.16] tracking-[-0.02em] sm:text-[34px]`}>
        {n === 0 && <span className="opacity-60">L&apos;IA regarde ta photo…</span>}
        {ROOM_TAGS.slice(0, n).map((g) => (
          <motion.span key={g.s} initial={{ opacity: 0, filter: "blur(8px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ duration: 0.7 }}>
            {g.s}{" "}
          </motion.span>
        ))}
        {t >= 4 && (
          <motion.em initial={{ opacity: 0, filter: "blur(8px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ duration: 0.9 }} className="text-[#a0522a]">
            un séjour où l&apos;on se voit déjà.
          </motion.em>
        )}
      </p>
    </div>
  );
}

const VISIT = [
  { p: "immo-studio", k: "Le matin", t: "Un salon au soleil, et le temps de lire.", pos: "17% 50%" },
  { p: "immo-living", k: "À midi", t: "Une cuisine ouverte où tout le monde finit.", pos: "36% 50%" },
  { p: "immo-villa", k: "L'après-midi", t: "Une terrasse, et l'eau à deux pas.", pos: "52% 50%" },
  { p: "immo-dusk", k: "Le soir", t: "La maison s'allume. Tu es rentré.", pos: "62% 50%" },
];

function AnnonceImmo({ price, url }: Props) {
  const display = `${newsreader.className} tracking-[-0.04em]`;
  const A = day({ bg: "#f7f0e5", ink: "#122b2c", muted: "#55645f", accent: "#a0522a", glow: "rgba(240,201,138,.42)", display, r: 14 });
  const B = night({ bg: "#0c1518", ink: "#f7f0e5", accent: "#f0c98a", on: "#122b2c", glow: "rgba(200,140,70,.17)", display, r: 14 });
  return (
    <div className={interTight.className}>
      <Act t={A}>
        <div className={HERO}>
          <Wrap className="relative flex items-center justify-between py-4">
            <LogoImmo />
            <Cta className="!min-h-[42px] rounded-full border border-[#122b2c]/25 !px-4 !text-[14px]">Essayer</Cta>
          </Wrap>
          <Wrap className="grid flex-1 content-evenly gap-5 pb-6 lg:grid-cols-2 lg:items-center">
            <h1 className={`${newsreader.className} text-[56px] leading-[0.94] tracking-[-0.045em] sm:text-[104px] lg:text-[90px]`}>
              <Words em="L'annonce est écrite.">Une photo.</Words>
            </h1>
            <RoomHero />
            <Cta className="w-full rounded-[14px] bg-[#122b2c] text-white lg:w-fit">
              Écrire ma première annonce <ArrowRight className="size-5" />
            </Cta>
          </Wrap>
        </div>
        <Marquee items={["Appartements", "Maisons", "Lofts", "Terrains", "Locaux", "Locations"]} className={`${newsreader.className} text-[30px] italic`} />
        <Show title="Le ton" em="de ton agence." text="Sobre, chaleureux ou haut de gamme. Choisis, la même photo raconte autre chose." demo={<Pick options={[["Sobre", "Séjour de 28 m², grande fenêtre, parquet en chevrons. Deux chambres sur cour."], ["Chaleureux", "On y lit au soleil dès le matin. Le salon respire, les chambres dorment au calme."], ["Haut de gamme", "Une lumière franche, un parquet en chevrons préservé, des volumes généreux : une adresse rare."]]} />} />
        <Steps title="Du mandat" em="à l'annonce." steps={[["Dépose tes photos", "Elles restent privées, dans ton espace."], ["Ajoute trois infos", "Surface, étage, quartier : l'IA s'occupe du reste."], ["Copie, publie", "Le texte est prêt pour tes portails habituels."]]} />
      </Act>

      <Scene steps={4} ms={2300} tall>
        {(s) => (
          <Bridge from={A} to={B} light={1} tall>
            {VISIT.map((v, i) => (
              <motion.div key={v.p} initial={false} animate={{ opacity: i <= s ? 1 : 0, scale: i <= s ? 1 : 1.12 }} transition={{ duration: 1.6, ease: "easeInOut" }} className="absolute inset-0">
                <Photo src={v.p} pos={v.pos} />
              </motion.div>
            ))}
            <span aria-hidden className="absolute inset-x-0 bottom-0 top-[35%]" style={{ background: `linear-gradient(to bottom, transparent, ${B.bg}e6 55%, ${B.bg})` }} />
            <Wrap className="absolute inset-x-0 bottom-[14%] text-[#f7f0e5]">
              <p className="text-[19px] text-[#f0c98a]">{VISIT[s].k}</p>
              <motion.h2 key={s} initial={{ opacity: 0, y: 24, filter: "blur(12px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 1, ease: EASE }} className={`${newsreader.className} mt-2 min-h-[150px] max-w-4xl text-[48px] leading-[1.02] tracking-[-0.035em] sm:text-[92px]`}>
                {VISIT[s].t}
              </motion.h2>
              <p className="mt-2 text-[15px] opacity-75">Quatre photos, quatre phrases. Exemple.</p>
            </Wrap>
          </Bridge>
        )}
      </Scene>

      <Act t={B}>
        <section className={PAD}>
          <Wrap className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-16">
            <H2 em="comprend aussi.">L&apos;acheteur de Londres</H2>
            <TwoLanguages />
          </Wrap>
        </section>
        <Show title="Rien" em="d'oublié." text="Les mentions attendues sont rassemblées et placées au bon endroit. Tu relis, tu publies." demo={<Rows rows={[["Surface et pièces", "68 m², trois pièces"], ["Diagnostic énergie", "Classe C, indiquée"], ["Honoraires", "Précisés en bas d'annonce"], ["Charges", "Montant annuel affiché"]]} />} />
        <BeforeAfter title="Oublie" em="« lumineux et fonctionnel »." photo="immo-living" pos="36% 50%" before={["Trente minutes devant une page blanche", "Les mêmes cinq adjectifs partout", "La version anglaise, un autre jour"]} after={["Un premier texte en quelques secondes", "Une phrase propre à chaque bien", "Le français et l'anglais ensemble"]} />
        <Calc title="Du temps pour tes visites." label={(n) => `${n} annonces par mois`} min={2} max={60} start={20} compute={(n) => (n * 30) / 60} unit="heures libérées chaque mois" note="Hypothèse : 30 minutes gagnées par annonce." />
        <PriceGlow>
          <motion.div initial={{ rotate: -7 }} whileInView={{ rotate: [-7, 5, -3, 1.5, 0] }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 2.2 }} style={{ transformOrigin: "50% 0%" }} className="mx-auto max-w-md">
            <div className="mx-auto flex h-14 max-w-[280px] justify-between">
              <span className="w-1 bg-[linear-gradient(to_bottom,transparent,#f0c98a)]" />
              <span className="w-1 bg-[linear-gradient(to_bottom,transparent,#f0c98a)]" />
            </div>
            <div className="rounded-[14px] bg-[linear-gradient(160deg,#fdf6ea,#ecd9ba)] p-8 text-center text-[#122b2c] shadow-[0_70px_120px_-30px_#000]">
              <p className={`${newsreader.className} text-[34px] italic`}>À saisir</p>
              <p className={`${newsreader.className} mt-4 text-[108px] leading-[0.85] tracking-[-0.06em]`}>{price} €</p>
              <p className="mt-4 text-[18px]">par mois, annonces illimitées</p>
              <ul className="mt-6 space-y-3 text-left text-[17px]">
                {["Français et anglais", "Prête pour tes portails habituels", "Le ton de ton agence, gardé"].map((x) => (
                  <li key={x} className="flex items-center gap-3">
                    <Check className="size-5 text-[#a0522a]" strokeWidth={3} /> {x}
                  </li>
                ))}
              </ul>
              <button type="button" className="mt-7 min-h-[56px] w-full rounded-[12px] bg-[#122b2c] text-[17px] font-bold text-white">
                Écrire 5 annonces offertes
              </button>
              <p className="mt-3 text-[15px] text-[#55645f]">Sans engagement</p>
            </div>
          </motion.div>
        </PriceGlow>
        <Questions
          items={[
            { q: "Je peux modifier l'annonce ?", a: "Chaque phrase est modifiable, et tu peux demander une autre version en un clic." },
            { q: "Ça marche pour la location ?", a: "Oui, vente comme location, appartement comme maison ou local." },
            { q: "Mes photos sont partagées ?", a: "Jamais. Elles restent dans ton espace et ne servent qu'à rédiger tes annonces." },
            { q: "L'IA peut se tromper ?", a: "Oui, c'est pourquoi tu relis toujours. Chaque information reste modifiable avant publication." },
            { q: "Toute l'agence peut l'utiliser ?", a: "Oui, l'abonnement couvre l'agence, avec un ton commun à tous." },
            { q: "Combien de photos faut-il ?", a: "Une suffit pour commencer. Avec cinq, le texte devient bien plus précis." },
          ]}
        />
        <Final photo="immo-dusk" pos="62% 50%" title="La prochaine se vend en une phrase." cta="Écrire ma première annonce" />
        <Footer name="AnnonceImmo" url={url} logo={<LogoImmo />} line={B.line} muted={B.muted} tagline="Les annonces immobilières écrites à partir de tes photos." />
      </Act>
    </div>
  );
}

function TwoLanguages() {
  const t = useSkin();
  const [en, setEn] = useState(false);
  const text = en ? "Sun-drenched, with herringbone floors and generous volumes: the living room you can already picture yourself in." : "Baigné de lumière, parquet en chevrons, tout en volumes : le séjour où l'on se voit déjà.";
  return (
    <div className="mt-10 max-w-3xl lg:mt-0">
      <div className="inline-flex rounded-full p-1" style={{ background: t.line }}>
        {["Français", "English"].map((l, i) => (
          <button key={l} type="button" aria-pressed={en === !!i} onClick={() => setEn(!!i)} className="relative min-h-[46px] px-6 text-[17px] font-semibold">
            {en === !!i && <motion.span layoutId="immo-lang" className="absolute inset-0 rounded-full" style={{ background: t.accent }} />}
            <span className="relative" style={en === !!i ? { color: t.on } : undefined}>
              {l}
            </span>
          </button>
        ))}
      </div>
      <p className={`${newsreader.className} mt-7 min-h-[200px] text-[36px] leading-[1.12] tracking-[-0.025em] sm:text-[52px] lg:min-h-[320px] lg:text-[46px]`}>
        <Typed key={text} text={text} speed={14} />
      </p>
    </div>
  );
}

const PAGES: Record<string, (p: Props) => ReactNode> = {
  RelanceFacture,
  AvisBoost,
  AgendaCoiff,
  MenuFlash,
  CoachPlan,
  AnnonceImmo,
};

export const LANDING_IDS = Object.keys(PAGES);

export function SaasLanding({ id, price, url }: { id: string; price: number; url: string }) {
  const Page = PAGES[id] ?? RelanceFacture;
  return (
    <MotionConfig reducedMotion="user">
      <div data-lp className="overflow-x-clip">
        <Page price={price} url={url} />
      </div>
    </MotionConfig>
  );
}
