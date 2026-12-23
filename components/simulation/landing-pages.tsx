"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, animate, motion, MotionConfig, useInView, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { Archivo, Bricolage_Grotesque, Fraunces, Inter_Tight, Newsreader, Space_Grotesk } from "next/font/google";
import { ArrowRight, Check, ChevronDown, Clock, Globe, MessageSquare, MoveHorizontal, Send, Sparkles, Star, X, Zap } from "lucide-react";

// The six sites the simulation "launches". Each one shows its product working
// on the first phone screen, then one full-screen scene that plays by itself
// when it comes into view (relances, ranking, night to morning, QR zoom,
// barbell, building). Nothing is pinned: the page always scrolls normally.
// Demos can be tapped and dragged. It prints its price on an object from its own trade. Product facts only:
// demo figures are labelled as examples, no invented customer quotes.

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
  return <div className={`mx-auto w-full max-w-6xl px-5 sm:px-8 ${className}`}>{children}</div>;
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
        <rect width="32" height="32" rx="9" fill={light ? "#0b1d7a" : "#1d4ed8"} />
        <path d="M10 8h8l4 4v12a1 1 0 0 1-1 1H10a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" fill="#fff" />
        <path d="M18 8v4h4" fill="#bfdbfe" />
        <path d="M12.5 19.5a3.6 3.6 0 1 0 1.2-3.4" stroke="#1d4ed8" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="m12.2 14.6.9 2.2 2.2-.7" stroke="#1d4ed8" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`text-[19px] font-bold tracking-[-0.03em] ${light ? "text-white" : "text-[#0b1220]"}`}>
        relance<span className={light ? "text-[#c3d0ff]" : "text-[#2563eb]"}>facture</span>
      </span>
    </span>
  );
}

function LogoAvis() {
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <path d="M6 5h20a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H14l-6 5v-5H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" fill="#14532d" />
        <path d="m16 8.5 1.9 3.9 4.3.6-3.1 3 .7 4.3-3.8-2-3.8 2 .7-4.3-3.1-3 4.3-.6Z" fill="#a3e635" />
      </svg>
      <span className="text-[21px] font-extrabold tracking-[-0.04em] text-[#14532d]">avisboost</span>
    </span>
  );
}

function LogoAgenda() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <circle cx="16" cy="16" r="15" fill="none" stroke="#9f1239" strokeWidth="1.4" />
        <circle cx="11.5" cy="20.5" r="3" fill="none" stroke="#9f1239" strokeWidth="1.6" />
        <circle cx="20.5" cy="20.5" r="3" fill="none" stroke="#9f1239" strokeWidth="1.6" />
        <path d="M13.4 18.3 21 7.5M18.6 18.3 11 7.5" stroke="#9f1239" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span className={`${fraunces.className} text-[22px] font-medium italic tracking-[-0.02em] text-[#3b0d1c]`}>Agenda Coiff</span>
    </span>
  );
}

function LogoMenu() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#ff6a1a" />
        <path d="M7 7h6v2H9v4H7Zm18 0v6h-2V9h-4V7ZM7 25v-6h2v4h4v2Zm18 0h-6v-2h4v-4h2Z" fill="#14110f" />
        <path d="M17.5 9 12 17h3.6l-1.1 6 5.5-8h-3.6Z" fill="#14110f" />
      </svg>
      <span className={`${spaceGrotesk.className} text-[20px] font-bold tracking-[-0.03em] text-white`}>
        MENU<span className="text-[#ff6a1a]">FLASH</span>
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
        <rect width="32" height="32" rx="7" fill="#0f3d3e" />
        <path d="M6 15 16 7l10 8" stroke="#f4d6a4" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M10 17h12M10 21h12M10 25h7" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className={`${newsreader.className} text-[23px] font-medium tracking-[-0.02em] text-[#0f3d3e]`}>
        Annonce<span className="italic">Immo</span>
      </span>
    </span>
  );
}

/** A full-screen scene that plays on its own once visible and rewinds when it has left the screen. */
function Scene({ steps, ms = 1300, children, className = "" }: { steps: number; ms?: number; className?: string; children: (stage: number, p: MotionValue<number>) => ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const playing = useInView(ref, { amount: 0.5 });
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
    const c = animate(p, 1, { duration: 4 * (1 - p.get()), ease: "easeInOut" });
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
    <section ref={ref} className={`relative h-[calc(100svh-44px)] min-h-[640px] overflow-hidden ${className}`}>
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

/* ───────────────────────── section kit, dressed by each site's theme ───────────────────────── */

type Theme = { bg: string; ink: string; muted: string; line: string; accent: string; on: string; panel: string; panelInk: string; display: string; r: number };

function H2({ t, children, className = "" }: { t: Theme; children: ReactNode; className?: string }) {
  return <h2 className={`${t.display} text-[44px] leading-[0.96] sm:text-[76px] ${className}`}>{children}</h2>;
}

function Marquee({ items, bg, ink, className = "" }: { items: string[]; bg: string; ink: string; className?: string }) {
  return (
    <div className="overflow-hidden py-5" style={{ background: bg, color: ink }}>
      <motion.div className={`flex w-max whitespace-nowrap ${className}`} animate={{ x: ["0%", "-50%"] }} transition={{ duration: 22, repeat: Infinity, ease: "linear" }}>
        {[0, 1].map((k) => (
          <span key={k} className="flex" aria-hidden={k === 1}>
            {[...items, ...items].map((x, i) => (
              <span key={i} className="px-6">
                {x}
              </span>
            ))}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/** Before and after on the same card: drag the handle, or watch it sweep once on arrival. */
function BeforeAfter({ t, title, before, after }: { t: Theme; title: ReactNode; before: string[]; after: string[] }) {
  const [v, setV] = useState(100);
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  useEffect(() => {
    if (!seen) return;
    const c = animate(100, 3, { duration: 1.8, delay: 0.7, ease: EASE, onUpdate: setV });
    return () => c.stop();
  }, [seen]);
  const side = (label: string, rows: string[], good: boolean) => (
    <div className="flex h-full flex-col px-7 pb-[72px] pt-5 sm:px-12 sm:pt-9" style={good ? { background: t.accent, color: t.on } : { background: "#d9d7d2", color: "#3d3b38" }}>
      <p className={`${t.display} text-[34px] sm:text-[52px]`}>{label}</p>
      <ul className="mt-4 flex flex-1 flex-col justify-around gap-2 text-[17px] leading-snug sm:text-[22px]">
        {rows.map((r) => (
          <li key={r} className="flex min-h-[52px] items-center gap-3">
            {good ? <Check className="size-6 shrink-0" strokeWidth={3} /> : <X className="size-6 shrink-0" strokeWidth={3} />}
            <span>{r}</span>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <section className="py-20 sm:py-28" style={{ background: t.bg, color: t.ink }}>
      <Wrap>
        <Reveal>
          <H2 t={t}>{title}</H2>
        </Reveal>
        <div ref={ref} className="relative mt-9 h-[460px] overflow-hidden" style={{ borderRadius: t.r }}>
          <div className="absolute inset-0">{side("Après", after, true)}</div>
          <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - v}% 0 0)` }}>
            {side("Avant", before, false)}
          </div>
          <span className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-white" style={{ left: `${v}%` }}>
            <span className="absolute bottom-3 left-1/2 flex size-12 -translate-x-1/2 items-center justify-center rounded-full bg-white text-black shadow-xl">
              <MoveHorizontal className="size-6" />
            </span>
          </span>
          <input type="range" min={0} max={100} value={v} onChange={(e) => setV(Number(e.target.value))} aria-label="Comparer avant et après" className="absolute inset-0 size-full cursor-ew-resize opacity-0 [touch-action:pan-y]" />
        </div>
      </Wrap>
    </section>
  );
}

function Steps({ t, title, steps }: { t: Theme; title: ReactNode; steps: [string, string][] }) {
  return (
    <section className="py-20 sm:py-28" style={{ background: t.bg, color: t.ink }}>
      <Wrap>
        <Reveal>
          <H2 t={t}>{title}</H2>
        </Reveal>
        <ol className="relative mt-12">
          <motion.span initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 1.6, ease: EASE }} className="absolute bottom-10 left-[27px] top-6 w-1 origin-top" style={{ background: t.accent }} />
          {steps.map(([a, b], i) => (
            <li key={a} className="relative pb-11 last:pb-0">
              <Reveal delay={i * 0.12} className="flex gap-5">
                <span className={`${t.display} flex size-14 shrink-0 items-center justify-center rounded-full text-[26px]`} style={{ background: t.accent, color: t.on }}>
                  {i + 1}
                </span>
                <span className="pt-2">
                  <b className="block text-[25px] leading-tight tracking-[-0.03em] sm:text-[34px]">{a}</b>
                  <span className="mt-2 block max-w-xl text-[18px] leading-snug" style={{ color: t.muted }}>
                    {b}
                  </span>
                </span>
              </Reveal>
            </li>
          ))}
        </ol>
      </Wrap>
    </section>
  );
}

function Calc({ t, title, label, min, max, start, compute, unit, note }: { t: Theme; title: ReactNode; label: (n: number) => string; min: number; max: number; start: number; compute: (n: number) => number; unit: string; note: string }) {
  const [n, setN] = useState(start);
  return (
    <section className="py-20 sm:py-28" style={{ background: t.panel, color: t.panelInk }}>
      <Wrap>
        <Reveal>
          <H2 t={t}>{title}</H2>
        </Reveal>
        <Reveal delay={0.1} className="mt-10">
          <p className={`${t.display} text-[min(27vw,190px)] leading-[0.85] tabular-nums`} style={{ color: t.accent }}>
            {Math.round(compute(n)).toLocaleString("fr-FR")}
          </p>
          <p className="mt-3 text-[22px] font-semibold leading-tight sm:text-[30px]">{unit}</p>
          <label className="mt-10 block text-[18px]">
            {label(n)}
            <input type="range" min={min} max={max} value={n} onChange={(e) => setN(Number(e.target.value))} className="mt-4 block h-11 w-full cursor-pointer [touch-action:pan-y]" style={{ accentColor: t.accent }} />
          </label>
          <p className="mt-3 text-[15px] opacity-75">{note}</p>
        </Reveal>
      </Wrap>
    </section>
  );
}

/** Full-bleed coloured blocks, one capability each, with its own small working demo. */
function Showcase({ t, items }: { t: Theme; items: { title: string; text: string; demo: ReactNode; bg: string; ink: string }[] }) {
  return (
    <>
      {items.map((it, i) => (
        <section key={it.title} className="py-16 sm:py-28" style={{ background: it.bg, color: it.ink }}>
          <Wrap className="grid items-center gap-9 lg:grid-cols-2 lg:gap-16">
            <Reveal className={i % 2 ? "lg:order-2" : ""}>
              <H2 t={t}>{it.title}</H2>
              <p className="mt-4 max-w-md text-[19px] leading-snug opacity-85">{it.text}</p>
            </Reveal>
            <Reveal delay={0.1}>{it.demo}</Reveal>
          </Wrap>
        </section>
      ))}
    </>
  );
}

function Final({ t, title, cta }: { t: Theme; title: ReactNode; cta: string }) {
  return (
    <section className="flex min-h-[80svh] flex-col justify-center py-20 text-center" style={{ background: t.accent, color: t.on }}>
      <Wrap>
        <Reveal>
          <h2 className={`${t.display} text-[60px] leading-[0.9] sm:text-[130px]`}>{title}</h2>
          <Cta className="mt-9 w-full max-w-sm" style={{ background: t.on, color: t.accent, borderRadius: t.r }}>
            {cta} <ArrowRight className="size-5" />
          </Cta>
        </Reveal>
      </Wrap>
    </section>
  );
}

/* Small demos used inside Showcase. */

const CARD = "w-full rounded-[26px] bg-white p-5 text-[#15161a] shadow-[0_40px_80px_-40px_rgba(0,0,0,0.5)]";

function Chat({ msgs, tint }: { msgs: [boolean, string][]; tint: string }) {
  return (
    <motion.div initial="off" whileInView="on" viewport={{ once: true, amount: 0.4 }} transition={{ staggerChildren: 0.55 }} className="mx-auto flex w-full max-w-[400px] flex-col gap-3 rounded-[44px] border-[9px] border-[#15161a] bg-white px-4 pb-8 pt-9 text-[17px] leading-snug text-[#15161a]">
      {msgs.map(([me, x]) => (
        <motion.p key={x} variants={{ off: { opacity: 0, y: 24, scale: 0.9 }, on: { opacity: 1, y: 0, scale: 1 } }} className={`max-w-[84%] rounded-[22px] px-4 py-3 ${me ? "self-end rounded-br-[5px]" : "self-start rounded-bl-[5px] bg-[#ececf0]"}`} style={me ? { background: tint } : undefined}>
          {x}
        </motion.p>
      ))}
    </motion.div>
  );
}

function Bars({ data, color, note }: { data: [string, number][]; color: string; note: string }) {
  const max = Math.max(...data.map((d) => d[1]));
  return (
    <div className={CARD}>
      <motion.div initial="off" whileInView="on" viewport={{ once: true, amount: 0.4 }} transition={{ staggerChildren: 0.09 }} className="flex h-[250px] items-end gap-2.5">
        {data.map(([l, v], i) => (
          <div key={l} className="flex h-full flex-1 flex-col justify-end text-center">
            <b className="text-[16px] tabular-nums">{v}</b>
            <motion.span variants={{ off: { scaleY: 0 }, on: { scaleY: 1 } }} transition={{ duration: 0.7, ease: EASE }} className="mt-1 block origin-bottom rounded-t-[8px]" style={{ height: `${(v / max) * 76}%`, background: color, opacity: 0.4 + (0.6 * (i + 1)) / data.length }} />
            <span className="mt-2 text-[14px] text-[#5d606b]">{l}</span>
          </div>
        ))}
      </motion.div>
      <p className="mt-3 text-[14px] text-[#5d606b]">{note}</p>
    </div>
  );
}

function Rows({ rows, color }: { rows: [string, string][]; color: string }) {
  return (
    <motion.ul initial="off" whileInView="on" viewport={{ once: true, amount: 0.4 }} transition={{ staggerChildren: 0.28 }} className={CARD}>
      {rows.map(([a, b], i) => (
        <li key={a} className={`flex min-h-[70px] items-center gap-4 ${i ? "border-t border-[#e6e6ea]" : ""}`}>
          <motion.span variants={{ off: { scale: 0 }, on: { scale: 1 } }} transition={{ type: "spring", stiffness: 420, damping: 18 }} className="flex size-9 shrink-0 items-center justify-center rounded-full text-white" style={{ background: color }}>
            <Check className="size-5" strokeWidth={3} />
          </motion.span>
          <span className="py-2 leading-tight">
            <b className="block text-[18px]">{a}</b>
            <span className="mt-0.5 block text-[16px] text-[#5d606b]">{b}</span>
          </span>
        </li>
      ))}
    </motion.ul>
  );
}

/** Tap an option, the answer rewrites itself. */
function Pick({ options, color, on = "#fff" }: { options: [string, string][]; color: string; on?: string }) {
  const [i, setI] = useState(0);
  return (
    <div className={CARD}>
      <div className="flex flex-wrap gap-2">
        {options.map(([l], k) => (
          <button key={l} type="button" aria-pressed={k === i} onClick={() => setI(k)} className="min-h-[46px] rounded-full px-4 text-[16px] font-semibold transition-colors" style={k === i ? { background: color, color: on } : { background: "#ececf0" }}>
            {l}
          </button>
        ))}
      </div>
      <p className="mt-5 min-h-[168px] text-[21px] font-medium leading-snug">
        <Typed key={i} text={options[i][1]} speed={16} />
      </p>
    </div>
  );
}

/* ───────────────────────── 1. RelanceFacture: papers get stamped ───────────────────────── */

const INVOICES = [
  { c: "Studio Lumen", n: "F-2026-118", a: 1200 },
  { c: "Atelier Nord", n: "F-2026-121", a: 680 },
  { c: "Maison Clé", n: "F-2026-124", a: 2450 },
];

function InvoiceStack() {
  const tick = useTick(6, 1000);
  const current = Math.floor(tick / 2);
  const stamped = tick % 2 === 1;
  const total = INVOICES.slice(0, current + (stamped ? 1 : 0)).reduce((s, i) => s + i.a, 0);
  return (
    <div className="relative mx-auto h-[350px] w-full max-w-[420px]">
      {INVOICES.map((inv, k) => {
        const pos = (k - current + 3) % 3;
        return (
          <motion.div
            key={inv.n}
            style={{ zIndex: 3 - pos }}
            animate={pos === 2 ? { x: [0, 330, 0], y: -52, scale: 0.86, rotate: [-4, 16, -9] } : { x: 0, y: pos * -26, scale: 1 - pos * 0.07, rotate: [-4, 5][pos] }}
            initial={false}
            transition={{ duration: 0.55, ease: EASE }}
            className="absolute inset-x-6 top-14 h-[260px] rounded-[6px] bg-white p-6 text-[#0b1220] shadow-[0_30px_60px_-20px_rgba(2,10,60,0.6)]"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[13px] text-[#64748b]">Facture {inv.n}</p>
                <p className="mt-0.5 text-[20px] font-bold tracking-[-0.03em]">{inv.c}</p>
              </div>
              <span className="size-9 rounded-full bg-[#1b3bff]" />
            </div>
            <div className="mt-5 space-y-2.5">
              {[88, 72, 54].map((w) => (
                <span key={w} className="block h-2 rounded-full bg-[#e8ecf5]" style={{ width: `${w}%` }} />
              ))}
            </div>
            <p className="mt-6 text-[40px] font-bold leading-none tracking-[-0.05em]">{inv.a.toLocaleString("fr-FR")} €</p>
            {pos === 0 && stamped && (
              <motion.span
                initial={{ scale: 1.5, opacity: 0, rotate: -22 }}
                animate={{ scale: 1, opacity: 1, rotate: -14 }}
                transition={{ type: "spring", stiffness: 520, damping: 30 }}
                className="absolute right-4 top-[92px] rounded-[10px] border-[5px] border-[#0a9f4b] bg-white/80 px-4 py-1 text-[34px] font-black uppercase tracking-[-0.02em] text-[#0a9f4b]"
              >
                Payée
              </motion.span>
            )}
          </motion.div>
        );
      })}
      <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center">
        <span className="flex items-baseline gap-2 rounded-full bg-[#0b1220] px-5 py-3 text-white shadow-2xl">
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
  { day: "J+1", bg: "#dfe8ff", ink: "#0b1220", m: "Bonjour, petit rappel pour la facture F-2026-118. Tout est en ordre de votre côté ?" },
  { day: "J+7", bg: "#ffd84d", ink: "#0b1220", m: "Sauf erreur, la facture est toujours en attente. Vous pouvez la régler ici en un clic." },
  { day: "J+15", bg: "#ff5a36", ink: "#1a0702", m: "Dernier rappel avant mise en demeure. Le lien de paiement est toujours actif." },
  { day: "Payé.", bg: "#0a9f4b", ink: "#ffffff", m: "" },
];

function RelanceFacture({ price, url }: Props) {
  const line = "#dde3ee";
  const muted = "#5b6475";
  const t: Theme = { bg: "#ffffff", ink: "#0b1220", muted, line, accent: "#1b3bff", on: "#ffffff", panel: "#0b1220", panelInk: "#ffffff", display: "font-bold tracking-[-0.055em]", r: 18 };
  return (
    <div className={`${interTight.className} bg-white text-[#0b1220]`}>
      <div className={`${HERO} bg-[#1b3bff] text-white`}>
        <Wrap className="flex items-center justify-between py-4">
          <LogoRelance light />
          <Cta className="!min-h-[42px] rounded-full bg-white !px-4 !text-[14px] text-[#1b3bff]">Essayer</Cta>
        </Wrap>
        <Wrap className="grid flex-1 items-center gap-6 pb-8 pt-4 lg:grid-cols-2">
          <div>
            <h1 className="text-[60px] font-bold leading-[0.9] tracking-[-0.06em] sm:text-[104px]">
              Payé.
              <br />
              Sans relancer.
            </h1>
            <p className="mt-4 max-w-md text-[18px] leading-snug text-white/85">Tes factures en retard se relancent toutes seules, jusqu&apos;au virement.</p>
            <Cta className="mt-6 rounded-[14px] bg-white text-[#1b3bff] max-lg:!hidden">
              Essayer 14 jours gratuits <ArrowRight className="size-5" />
            </Cta>
          </div>
          <InvoiceStack />
        </Wrap>
        <Wrap className="pb-6 lg:hidden">
          <Cta className="w-full rounded-[14px] bg-white text-[#1b3bff]">
            Essayer 14 jours gratuits <ArrowRight className="size-5" />
          </Cta>
        </Wrap>
      </div>

      <Marquee items={["Freelances", "Artisans", "Agences", "Consultants", "Photographes", "Studios"]} bg="#0b1220" ink="#ffffff" className="text-[24px] font-semibold tracking-[-0.03em]" />

      <Scene steps={4}>
        {(s) => {
          const r = RELANCES[s];
          return (
            <motion.div animate={{ backgroundColor: r.bg, color: r.ink }} initial={false} transition={{ duration: 0.45 }} className="absolute inset-0 flex flex-col justify-center">
              <Wrap className="grid items-center gap-6 lg:grid-cols-2">
                <div>
                  <p className="text-[19px] font-semibold">{s < 3 ? "La relance part toute seule" : "Et ton argent arrive"}</p>
                  <motion.p key={r.day} initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45, ease: EASE }} className="text-[116px] font-bold leading-[0.95] tracking-[-0.07em] sm:text-[200px]">
                    {r.day}
                  </motion.p>
                </div>
                <div className="flex h-[356px] flex-col gap-3">
                  {RELANCES.slice(0, Math.min(s + 1, 3)).map((x, i) => (
                    <motion.div key={x.day} initial={{ opacity: 0, y: 40, scale: 0.94 }} animate={{ opacity: i === s || s === 3 ? 1 : 0.62, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 26 }} className="rounded-[20px] rounded-bl-[4px] bg-white p-4 text-[16px] leading-snug text-[#0b1220]">
                      {x.m}
                    </motion.div>
                  ))}
                  {s === 3 && (
                    <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} className="flex items-center gap-3 rounded-[20px] bg-[#0b1220] p-4 text-white">
                      <Check className="size-7 shrink-0 text-[#4ade80]" strokeWidth={3} />
                      <span className="text-[17px] font-semibold">Studio Lumen a payé 1 200 €</span>
                    </motion.div>
                  )}
                </div>
              </Wrap>
            </motion.div>
          );
        }}
      </Scene>
      <BeforeAfter
        t={t}
        title="Récupère tes soirées."
        before={["Un tableur à vérifier chaque semaine", "Le message gênant que tu repousses", "Des factures oubliées depuis des mois"]}
        after={["Chaque facture est suivie toute seule", "Le bon mot part au bon moment", "Tu es prévenu dès que l'argent arrive"]}
      />

      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal>
            <h2 className="max-w-3xl text-[44px] font-bold leading-[0.98] tracking-[-0.05em] sm:text-[72px]">Ton client croit que c&apos;est toi.</h2>
          </Reveal>
          <ul className="mt-10">
            {[
              [Send, "Envoyé depuis ton adresse", "Ta signature, ton ton, ton nom."],
              [Zap, "Un lien pour payer dans chaque message", "Carte ou virement, sans créer de compte."],
              [Clock, "En pause quand tu veux", "Un client t'a prévenu ? Un geste, et la relance attend."],
            ].map(([Icon, t, d]) => {
              const I = Icon as typeof Send;
              return (
                <li key={t as string} style={{ borderTop: `1px solid ${line}` }}>
                  <Reveal className="flex gap-5 py-6">
                    <I className="mt-1 size-7 shrink-0 text-[#1b3bff]" />
                    <span>
                      <b className="block text-[22px] leading-tight tracking-[-0.03em] sm:text-[28px]">{t as string}</b>
                      <span className="mt-1.5 block text-[17px]" style={{ color: muted }}>
                        {d as string}
                      </span>
                    </span>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        </Wrap>
      </section>

      <Showcase
        t={t}
        items={[
          { title: "Tu choisis le ton.", text: "Cordial avec un bon client, ferme avec un habitué du retard. Touche pour essayer.", bg: "#ffd84d", ink: "#0b1220", demo: <Pick color="#1b3bff" options={[["Cordial", "Bonjour Paul, j'espère que tout va bien. Je me permets un petit rappel pour la facture de mars."], ["Ferme", "Bonjour Paul, la facture de mars est échue depuis 7 jours. Merci de la régler cette semaine."], ["Dernier rappel", "Bonjour Paul, sans règlement sous 8 jours, je devrai engager une mise en demeure."]]} /> },
          { title: "Tu vois tout arriver.", text: "Un seul écran : ce qui est payé, ce qui est relancé, ce qui reste à venir.", bg: "#0b1220", ink: "#ffffff", demo: <Rows color="#0a9f4b" rows={[["Studio Lumen, 1 200 €", "Payée ce matin par carte"], ["Atelier Nord, 680 €", "Relancée hier, lien ouvert"], ["Maison Clé, 2 450 €", "Prochaine relance jeudi"], ["Café Nino, 340 €", "En pause, à ta demande"]]} /> },
          { title: "Et ta trésorerie respire.", text: "Suis tes encaissements mois par mois, sans ouvrir un tableur.", bg: "#dfe8ff", ink: "#0b1220", demo: <Bars color="#1b3bff" note="Exemple d'encaissements, en centaines d'euros" data={[["Jan", 12], ["Fév", 15], ["Mar", 21], ["Avr", 26], ["Mai", 33], ["Juin", 38]]} /> },
        ]}
      />
      <Steps t={t} title="Prêt avant la fin de ton café." steps={[["Importe tes factures", "Un fichier ou ton outil de facturation : tout arrive d'un coup."], ["Valide tes trois messages", "Ils sont déjà écrits. Garde-les ou mets-les à ta façon."], ["Retourne travailler", "Tu reçois une notification à chaque paiement."]]} />
      <Calc t={{ ...t, accent: "#ffd84d" }} title="Combien d'heures tu perds ?" label={(n) => `${n} factures en retard par mois`} min={1} max={30} start={8} compute={(n) => n * 0.75} unit="heures rendues chaque mois" note="Calcul : 3 relances de 15 minutes par facture." />
      <section data-prix className="bg-[#1b3bff] px-5 py-20 sm:py-28">
        <Reveal className="mx-auto max-w-md">
          <div className="relative -rotate-2 rounded-[6px] bg-white p-7 shadow-[0_50px_90px_-30px_rgba(2,10,60,0.7)]">
            <div className="flex justify-between text-[14px]" style={{ color: muted }}>
              <span>Facture n° 001</span>
              <span>À ton nom</span>
            </div>
            <p className="mt-5 text-[84px] font-bold leading-none tracking-[-0.07em]">{price} €</p>
            <p className="mt-1 text-[17px]" style={{ color: muted }}>
              par mois, la seule que tu paieras avec plaisir.
            </p>
            <ul className="mt-6 text-[16px]">
              {["Factures et clients illimités", "Relances e-mail et SMS", "Lien de paiement intégré"].map((t) => (
                <li key={t} className="flex justify-between py-3" style={{ borderTop: `1px dashed ${line}` }}>
                  {t} <span className="font-semibold">inclus</span>
                </li>
              ))}
              <li className="flex justify-between border-t-2 border-[#0b1220] py-3 text-[18px] font-bold">
                À payer aujourd&apos;hui <span>0 €</span>
              </li>
            </ul>
            <button type="button" className="mt-4 min-h-[54px] w-full rounded-[14px] bg-[#1b3bff] text-[17px] font-bold text-white">
              Commencer mes 14 jours
            </button>
            <p className="mt-3 text-center text-[14px]" style={{ color: muted }}>
              Sans engagement
            </p>
          </div>
        </Reveal>
      </section>

      <Wrap className="py-20">
        <Faq
          line={line}
          text="#0b1220"
          muted={muted}
          open="#1b3bff"
          items={[
            { q: "Mes clients sauront que c'est automatique ?", a: "Non. Les messages partent de ton adresse e-mail, signés de ton nom, avec le ton que tu as choisi." },
            { q: "Où va l'argent ?", a: "Directement sur ton compte bancaire. RelanceFacture ne touche jamais à tes paiements." },
            { q: "Il y a un engagement ?", a: "Aucun. L'abonnement se résilie à tout moment depuis ton espace." },
            { q: "Je peux mettre une relance en pause ?", a: "Oui, facture par facture, en un geste. Utile quand un client t'a prévenu d'un retard." },
            { q: "Ça marche avec mon outil de facturation ?", a: "Si ton outil exporte un fichier CSV, oui. Tu l'importes et les factures sont reconnues." },
            { q: "Et si le client paie entre-temps ?", a: "La séquence s'arrête aussitôt. Personne ne reçoit de rappel pour une facture réglée." },
          ]}
        />
      </Wrap>
      <Final t={t} title="Fais-toi payer." cta="Essayer 14 jours gratuits" />
      <Footer name="RelanceFacture" url={url} logo={<LogoRelance />} line={line} muted={muted} tagline="Les relances de factures automatiques pour les indépendants." />
    </div>
  );
}

/* ───────────────────────── 2. AvisBoost: the rating is the hero ───────────────────────── */

const NOTES = [4.1, 4.2, 4.4, 4.5, 4.7, 4.8, 4.8, 4.8];

function StarRow({ value, className = "" }: { value: number; className?: string }) {
  const id = useId();
  return (
    <div className={`flex gap-1 ${className}`} aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className="flex-1">
          <defs>
            <clipPath id={`${id}-${i}`}>
              <motion.rect x="0" y="0" height="24" initial={false} animate={{ width: Math.min(1, Math.max(0, value - i)) * 24 }} transition={{ duration: 0.6, ease: EASE }} />
            </clipPath>
          </defs>
          <path d={STAR} fill="#d9d5c2" />
          <path d={STAR} fill="#ffb800" clipPath={`url(#${id}-${i})`} />
        </svg>
      ))}
    </div>
  );
}
const STAR = "m12 1.6 3.2 6.5 7.2 1-5.2 5 1.2 7.2L12 17.9l-6.4 3.4 1.2-7.2-5.2-5 7.2-1Z";

function RatingHero() {
  const t = useTick(NOTES.length, 1100);
  const note = NOTES[t];
  const pings = ["SMS envoyé à Julie", "Julie laisse 5 étoiles", "SMS envoyé à Karim", "Karim laisse 5 étoiles", "Réponse écrite par l'IA", "Ta note vient de monter"];
  return (
    <div className="relative">
      <div className="flex justify-center text-[min(56vw,320px)] font-extrabold leading-[0.95] tracking-[-0.09em] text-[#14532d]">
        <span>4</span>
        <span className="text-[#6cbf12]">,</span>
        <motion.span key={note} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.4, ease: EASE }}>
          {Math.round((note % 1) * 10)}
        </motion.span>
      </div>
      <StarRow value={note} className="mx-auto mt-2 max-w-[430px]" />
      <div className="mt-5 flex h-[52px] justify-center">
        <AnimatePresence mode="wait">
          <motion.span key={Math.min(t, 5)} initial={{ opacity: 0, y: 18, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.22 }} className="flex h-full items-center gap-2.5 rounded-full bg-[#14532d] px-5 text-[16px] font-semibold text-white">
            {t % 2 ? <Star className="size-5 fill-[#ffb800] text-[#ffb800]" /> : <MessageSquare className="size-5 text-[#b8f34a]" />}
            {pings[Math.min(t, 5)]}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

const SHOPS = ["Pains & Co", "La Mie Dorée", "Fournil du Pont", "Maison Levain"];

function AvisBoost({ price, url }: Props) {
  const line = "#d8d9c5";
  const muted = "#4c6353";
  const t: Theme = { bg: "#f3f2e4", ink: "#14532d", muted, line, accent: "#14532d", on: "#b8f34a", panel: "#14532d", panelInk: "#ffffff", display: "font-extrabold tracking-[-0.05em]", r: 32 };
  return (
    <div className={`${bricolage.className} bg-[#f3f2e4] text-[#14532d]`}>
      <div className={HERO}>
        <Wrap className="flex items-center justify-between py-4">
          <LogoAvis />
          <Cta className="!min-h-[42px] rounded-full bg-[#14532d] !px-4 !text-[14px] text-white">Démarrer</Cta>
        </Wrap>
        <Wrap className="grid flex-1 content-evenly gap-6 pb-6 lg:grid-cols-2 lg:items-center">
          <div className="lg:order-2">
            <RatingHero />
          </div>
          <div>
            <h1 className="text-[46px] font-extrabold leading-[0.95] tracking-[-0.05em] sm:text-[84px]">Tes clients t&apos;adorent. Fais-le savoir.</h1>
            <p className="mt-3 max-w-md text-[18px] leading-snug" style={{ color: muted }}>
              Un SMS après chaque visite, et les avis Google arrivent.
            </p>
            <Cta className="mt-5 w-full rounded-full bg-[#b8f34a] text-[#14532d] sm:w-auto">
              Lancer mes avis <ArrowRight className="size-5" />
            </Cta>
          </div>
        </Wrap>
        <p className="pb-3 text-center text-[13px]" style={{ color: muted }}>
          Exemple de progression
        </p>
      </div>

      <Marquee items={["Boulangeries", "Garages", "Restaurants", "Fleuristes", "Instituts", "Cavistes"]} bg="#b8f34a" ink="#14532d" className="text-[26px] font-extrabold tracking-[-0.04em]" />

      <Scene steps={5} className="bg-[#14532d]">
        {(s) => {
          return (
            <>
              <svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
                <g stroke="#1d6b3c" strokeWidth="16" fill="none">
                  <path d="M-20 150 420 60M-20 420 420 330M-20 700 420 610M90-20 150 820M300-20 330 820" />
                  <path d="M-20 560C120 500 250 580 420 470" stroke="#1f7a57" strokeWidth="34" />
                </g>
              </svg>
              <Wrap className="relative flex h-full flex-col justify-center gap-7 text-white">
                <h2 className="text-[42px] font-extrabold leading-[0.95] tracking-[-0.05em] sm:text-[72px]">
                  Chaque avis te rend <span className="text-[#b8f34a]">plus visible.</span>
                </h2>
                <ul className="relative h-[350px] max-w-xl">
                  {[...SHOPS, "Ta boulangerie"].map((n, k) => {
                    const me = k === 4;
                    const rank = me ? 4 - s : k + (k >= 4 - s ? 1 : 0);
                    return (
                      <motion.li key={n} initial={false} animate={{ y: rank * 70 }} transition={{ type: "spring", stiffness: 200, damping: 24 }} className={`absolute inset-x-0 top-0 flex h-[62px] items-center gap-4 rounded-[18px] px-4 ${me ? "z-10 bg-[#b8f34a] text-[#14532d] shadow-[0_20px_50px_-10px_rgba(0,0,0,0.6)]" : "bg-[#0d3d20] text-white/80"}`}>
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
                <p className="text-[14px] text-white/70">Exemple. Google décide du classement, les avis y contribuent.</p>
              </Wrap>
            </>
          );
        }}
      </Scene>
      <Steps t={t} title="En place avant midi." steps={[["Connecte ta fiche Google", "Ta note et tes avis existants arrivent dans ton tableau."], ["Ajoute tes clients du jour", "Un numéro, ou un QR code posé au comptoir."], ["Regarde les avis tomber", "Le SMS part après la visite. L'IA prépare la réponse."]]} />

      <section className="py-20 sm:py-28">
        <Wrap className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <h2 className="text-[44px] font-extrabold leading-[0.95] tracking-[-0.05em] sm:text-[72px]">L&apos;IA répond pendant que tu sers.</h2>
          </Reveal>
          <motion.div initial="off" whileInView="on" viewport={{ once: true, amount: 0.5 }} className="text-[17px] leading-snug">
            <motion.div variants={{ off: { opacity: 0, x: -30 }, on: { opacity: 1, x: 0 } }} className="mr-8 rounded-[24px] rounded-bl-[4px] bg-white p-5">
              <StarRow value={5} className="w-28" />
              <p className="mt-2">Les croissants du dimanche, une tuerie. Accueil au top !</p>
            </motion.div>
            <motion.div variants={{ off: { opacity: 0, x: 30 }, on: { opacity: 1, x: 0, transition: { delay: 0.5 } } }} className="ml-8 mt-3 rounded-[24px] rounded-br-[4px] bg-[#14532d] p-5 text-white">
              Merci beaucoup ! La fournée de dimanche sort à 7 h 30, on vous en garde deux bien dorés.
              <span className="mt-2 flex items-center gap-1.5 text-[14px] text-[#b8f34a]">
                <Sparkles className="size-4" /> Écrite par l&apos;IA, relue par toi
              </span>
            </motion.div>
          </motion.div>
        </Wrap>
      </section>

      <Showcase
        t={t}
        items={[
          { title: "Un SMS, au bon moment.", text: "Il part après la visite, quand le souvenir est encore frais.", bg: "#ffb800", ink: "#2d2300", demo: <Chat tint="#b8f34a" msgs={[[false, "Merci pour ta visite au Fournil ! 30 secondes pour nous laisser un avis ?"], [false, "avis.link/fournil"], [true, "Avec plaisir, c'était délicieux !"], [false, "Merci Julie, à très vite."]]} /> },
          { title: "Un souci ? Tu le sais tout de suite.", text: "Un avis négatif te prévient dans la minute, avec une réponse posée déjà prête.", bg: "#14532d", ink: "#ffffff", demo: <Pick color="#14532d" options={[["L'avis", "« 20 minutes d'attente samedi, dommage. »"], ["La réponse proposée", "Bonjour, vous avez raison, samedi nous étions débordés. Une deuxième caisse ouvre dès cette semaine. On espère vous revoir."]]} /> },
          { title: "Ta progression, noir sur blanc.", text: "Le nombre d'avis, ta note et les mots qui reviennent le plus.", bg: "#dcedc0", ink: "#14532d", demo: <Bars color="#14532d" note="Exemple d'avis reçus par mois" data={[["Jan", 3], ["Fév", 8], ["Mar", 14], ["Avr", 19], ["Mai", 27], ["Juin", 34]]} /> },
        ]}
      />
      <BeforeAfter t={t} title="Du silence aux étoiles." before={["Les clients contents repartent sans rien dire", "Seuls les mécontents écrivent", "Tes réponses attendent des semaines"]} after={["Chaque client reçoit une invitation", "Ta fiche raconte la vraie histoire", "Chaque avis a sa réponse"]} />
      <Calc t={{ ...t, accent: "#b8f34a" }} title="Combien d'avis tu laisses filer ?" label={(n) => `${n} clients par jour`} min={5} max={100} start={30} compute={(n) => n * 26 * 0.1} unit="avis possibles chaque mois" note="Hypothèse : 1 client sur 10 laisse un avis, 26 jours d'ouverture." />
      <section data-prix className="overflow-hidden bg-[#b8f34a] py-20 sm:py-28">
        <Wrap className="flex flex-col items-center text-center">
          <motion.div initial={{ rotate: -40, scale: 0.6, opacity: 0 }} whileInView={{ rotate: -8, scale: 1, opacity: 1 }} viewport={{ once: true, amount: 0.4 }} transition={{ type: "spring", stiffness: 120, damping: 14 }} className="flex aspect-square w-[300px] flex-col items-center justify-center rounded-full bg-[#14532d] text-white sm:w-[380px]">
            <span className="text-[108px] font-extrabold leading-[0.85] tracking-[-0.07em]">{price} €</span>
            <span className="mt-3 text-[20px]">par mois, SMS inclus</span>
          </motion.div>
          <ul className="mt-9 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[17px] font-semibold">
            {["Réponses IA", "Alerte avis négatif", "Sans engagement"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <Check className="size-5" strokeWidth={3} /> {t}
              </li>
            ))}
          </ul>
          <button type="button" className="mt-7 min-h-[56px] w-full max-w-sm rounded-full bg-[#14532d] text-[18px] font-bold text-white">
            Lancer mes avis
          </button>
        </Wrap>
      </section>

      <Wrap className="py-20">
        <Faq
          line={line}
          text="#14532d"
          muted={muted}
          open="#4d8f0a"
          items={[
            { q: "C'est autorisé par Google ?", a: "Oui. Demander un avis à tous ses clients est autorisé. Trier les clients ou les récompenser ne l'est pas : on ne fait ni l'un ni l'autre." },
            { q: "Je dois installer quelque chose ?", a: "Non, tout se passe dans ton navigateur, sur ordinateur ou sur téléphone." },
            { q: "Et si j'ai plusieurs boutiques ?", a: "Chaque établissement a sa fiche, son tableau de bord et son abonnement." },
            { q: "Je peux relire les réponses de l'IA ?", a: "Oui. Tu choisis : validation avant publication, ou envoi automatique." },
            { q: "Ma place dans Google est garantie ?", a: "Non, personne ne peut la garantir. Google décide, et les avis font partie des critères." },
            { q: "Mes clients reçoivent beaucoup de SMS ?", a: "Un seul après leur visite. Ils peuvent se désinscrire à tout moment." },
          ]}
        />
      </Wrap>
      <Final t={t} title="Ta prochaine étoile t'attend." cta="Lancer mes avis" />
      <Footer name="AvisBoost" url={url} logo={<LogoAvis />} line={line} muted={muted} tagline="Plus d'avis Google pour les commerces de quartier." />
    </div>
  );
}

/* ───────────────────────── 3. AgendaCoiff: the salon books itself at night ───────────────────────── */

const NIGHT = [
  { h: "22:58", n: "Inès", s: "Balayage", d: "mardi, 10 h" },
  { h: "23:47", n: "Mehdi", s: "Coupe + barbe", d: "mardi, 14 h" },
  { h: "00:26", n: "Clara", s: "Brushing", d: "mercredi, 9 h" },
];

function NightHero() {
  const t = useTick(5, 1300);
  const shown = Math.min(t, 3);
  const time = shown === 0 ? "22:31" : NIGHT[shown - 1].h;
  return (
    <div>
      <div className={`${fraunces.className} flex justify-center text-[min(31vw,190px)] leading-none tracking-[-0.06em] text-[#ffd9e0] tabular-nums`}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={time} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -40 }} transition={{ duration: 0.5, ease: EASE }}>
            {time}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="mx-auto mt-5 flex h-[236px] max-w-[440px] flex-col gap-2.5">
        <AnimatePresence>
          {NIGHT.slice(0, shown).map((b) => (
            <motion.div key={b.n} initial={{ opacity: 0, y: 50, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 24 }} className="flex items-center gap-3.5 rounded-[20px] bg-[#fff4f2] p-3.5 text-[#3b0d1c]">
              <span className={`${fraunces.className} flex size-11 shrink-0 items-center justify-center rounded-full bg-[#ff8fa3] text-[21px]`}>{b.n[0]}</span>
              <span className="text-[16px] leading-tight">
                <b>{b.n}</b> a réservé
                <br />
                <span className="text-[#7c4a56]">
                  {b.s}, {b.d}
                </span>
              </span>
              <Check className="ml-auto size-5 text-[#9f1239]" strokeWidth={3} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

const DAY = [
  ["9 h", "Clara", "Brushing", "#ff8fa3", 1],
  ["10 h", "Inès", "Balayage", "#9f1239", 2],
  ["12 h", "Noé", "Coupe", "#e9a13b", 1],
  ["14 h", "Mehdi", "Coupe + barbe", "#5b2a86", 1],
  ["15 h", "Lou", "Couleur", "#d6456a", 2],
  ["17 h", "Sami", "Barbe", "#2f6f62", 1],
] as const;

function AgendaCoiff({ price, url }: Props) {
  const line = "#ecd6d2";
  const muted = "#7c4a56";
  const t: Theme = { bg: "#fff4f2", ink: "#3b0d1c", muted, line, accent: "#b8173f", on: "#fff4f2", panel: "#2a0613", panelInk: "#fff4f2", display: `${fraunces.className} tracking-[-0.045em]`, r: 30 };
  return (
    <div className={`bg-[#fff4f2] text-[#3b0d1c]`}>
      <div className={`${HERO} bg-[#2a0613] text-[#fff4f2]`}>
        <svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMin slice" className="absolute inset-y-0 right-0 h-full w-full lg:w-[420px]" aria-hidden>
          <circle cx="330" cy="150" r="54" fill="#ffd9e0" />
          <circle cx="307" cy="137" r="50" fill="#2a0613" />
          {Array.from({ length: 26 }, (_, i) => (
            <circle key={i} cx={(i * 97) % 400} cy={(i * 61) % 420} r={i % 4 ? 1 : 1.9} fill="#ffb9c6" opacity={0.7} />
          ))}
        </svg>
        <Wrap className="relative flex items-center justify-between py-4">
          <span className="rounded-full bg-[#fff4f2] py-1 pl-1.5 pr-4">
            <LogoAgenda />
          </span>
        </Wrap>
        <Wrap className="relative grid flex-1 content-evenly gap-5 pb-7 lg:grid-cols-2 lg:items-center">
          <div>
            <h1 className={`${fraunces.className} text-[50px] leading-[0.96] tracking-[-0.045em] sm:text-[86px]`}>
              Le salon est fermé. <em className="text-[#ff8fa3]">Il se remplit.</em>
            </h1>
            <Cta className="mt-6 rounded-full bg-[#ff8fa3] text-[#2a0613] max-lg:!hidden">
              Ouvrir mon agenda <ArrowRight className="size-5" />
            </Cta>
          </div>
          <NightHero />
          <Cta className="w-full rounded-full bg-[#ff8fa3] text-[#2a0613] lg:!hidden">
            Ouvrir mon agenda <ArrowRight className="size-5" />
          </Cta>
        </Wrap>
      </div>

      <Marquee items={["Coiffeurs", "Barbiers", "Coloristes", "Instituts", "Ongleries"]} bg="#ff8fa3" ink="#2a0613" className={`${fraunces.className} text-[28px] italic`} />

      <Scene steps={7} ms={750}>
        {(s) => (
          <motion.div initial={false} animate={{ backgroundColor: ["#2a0613", "#5a1230", "#a33a52", "#e98a83", "#ffc9b0", "#ffe6d8", "#fff4f2"][s], color: s < 3 ? "#fff4f2" : "#3b0d1c" }} transition={{ duration: 0.5 }} className="absolute inset-0">
            <Wrap className="flex h-full flex-col justify-center gap-6 lg:grid lg:grid-cols-2 lg:items-center">
              <h2 className={`${fraunces.className} text-[42px] leading-[0.98] tracking-[-0.045em] sm:text-[76px]`}>{s < 6 ? "Pendant que tu dors, ta journée se construit." : "9 h. Tu ouvres. C'est complet."}</h2>
              <div className="flex w-full flex-col gap-1.5">
                {DAY.map(([h, n, srv, c, len], i) => (
                  <div key={h} className="flex gap-3" style={{ height: len === 2 ? 84 : 52 }}>
                    <span className="w-11 shrink-0 pt-1 text-[15px] tabular-nums">{h}</span>
                    <div className="relative flex-1 rounded-[14px] border border-dashed border-current/30">
                      <motion.div initial={false} animate={i < s ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }} transition={{ duration: 0.45, ease: EASE }} className="absolute -inset-px flex origin-left items-center justify-between rounded-[14px] px-4 text-[17px] text-white" style={{ background: c, color: c === "#ff8fa3" || c === "#e9a13b" ? "#2a0613" : "#fff" }}>
                        <b>{n}</b>
                        <span>{srv}</span>
                      </motion.div>
                    </div>
                  </div>
                ))}
              </div>
            </Wrap>
          </motion.div>
        )}
      </Scene>
      <Showcase
        t={t}
        items={[
          { title: "Trente secondes, c'est réservé.", text: "Prestation, jour, prénom. Tes clients réservent sans créer de compte. Essaie.", bg: "#ffc9b0", ink: "#3b0d1c", demo: <Pick color="#b8173f" options={[["Coupe", "Jeudi à 14 h avec Léa. 45 minutes, 32 €. Acompte de 10 €. C'est noté !"], ["Balayage", "Mardi à 10 h avec Sam. 2 h 30, 95 €. Acompte de 25 €. C'est noté !"], ["Barbe", "Ce soir à 18 h 30 avec Léa. 20 minutes, 18 €. Sans acompte. À tout à l'heure !"]]} /> },
          { title: "Le rappel part avant l'oubli.", text: "La veille, puis le matin même. Ton client confirme ou déplace d'un geste.", bg: "#9f1239", ink: "#fff4f2", demo: <Chat tint="#ffc9d2" msgs={[[false, "Bonjour Inès, on vous attend demain à 10 h pour votre balayage."], [true, "Je peux décaler à 11 h ?"], [false, "C'est fait : mardi, 11 h. À demain !"], [true, "Parfait, merci !"]]} /> },
        ]}
      />

      <section className="py-20 sm:py-28">
        <Wrap>
          {[
            ["Un acompte à la réservation,", "et les lapins disparaissent."],
            ["Un SMS la veille,", "et personne n'oublie."],
            ["Un lien sur Instagram,", "et ton téléphone se tait."],
          ].map(([a, b], i) => (
            <Reveal key={a} className={`${fraunces.className} py-7 text-[36px] leading-[1.02] tracking-[-0.04em] sm:text-[68px]`}>
              <p style={i ? { borderTop: `1px solid ${line}`, paddingTop: 32 } : undefined}>
                {a} <em className="text-[#b8173f]">{b}</em>
              </p>
            </Reveal>
          ))}
        </Wrap>
      </section>

      <Showcase
        t={t}
        items={[
          { title: "Toute l'équipe, un seul agenda.", text: "Chacun ses horaires, ses pauses et ses congés. Rien ne se chevauche.", bg: "#2a0613", ink: "#fff4f2", demo: <Rows color="#b8173f" rows={[["Léa, coupe et barbe", "9 h à 18 h, pause à 13 h"], ["Sam, coloriste", "Mardi au samedi"], ["Nora, apprentie", "Shampooings et brushings"], ["Fermeture annuelle", "Bloquée du 1er au 15 août"]]} /> },
        ]}
      />
      <Steps t={t} title="Ouvert ce soir." steps={[["Ajoute tes prestations", "Durée, prix, acompte : tu remplis une fois."], ["Partage ton lien", "Instagram, Google, vitrine : partout où l'on te cherche."], ["Pose ton téléphone", "Les réservations arrivent pendant que tu coupes."]]} />
      <BeforeAfter t={t} title="Le téléphone se tait enfin." before={["Il sonne au milieu de chaque coupe", "Un carnet raturé que toi seul comprends", "Des fauteuils vides sans prévenir"]} after={["Les clients réservent en ligne, même la nuit", "Un agenda clair pour toute l'équipe", "Un acompte qui protège ton temps"]} />
      <Calc t={{ ...t, accent: "#ff8fa3" }} title="Ce que te coûtent les lapins." label={(n) => `${n} rendez-vous manqués par semaine`} min={1} max={12} start={3} compute={(n) => n * 35 * 4} unit="euros perdus chaque mois" note="Calcul : 35 € par rendez-vous, 4 semaines." />
      <section data-prix className="bg-[#ff8fa3] px-5 py-20 sm:py-28">
        <Reveal className="mx-auto max-w-md">
          <div className="rounded-[28px] bg-[#fff4f2]">
            <div className="p-7">
              <p className="text-[17px]">Ton prochain rendez-vous</p>
              <p className={`${fraunces.className} mt-2 text-[92px] leading-none tracking-[-0.06em]`}>{price} €</p>
              <p className="mt-1 text-[17px]" style={{ color: muted }}>
                par mois pour tout le salon
              </p>
            </div>
            <div className="relative border-t-2 border-dashed border-[#ff8fa3]">
              <span className="absolute -left-3.5 -top-3.5 size-7 rounded-full bg-[#ff8fa3]" />
              <span className="absolute -right-3.5 -top-3.5 size-7 rounded-full bg-[#ff8fa3]" />
            </div>
            <div className="p-7">
              <ul className="space-y-2.5 text-[17px]">
                {["Rendez-vous illimités", "Rappels SMS inclus", "Acompte en ligne", "Jusqu'à 5 coiffeurs"].map((t) => (
                  <li key={t} className="flex items-center gap-3">
                    <Check className="size-5 text-[#b8173f]" strokeWidth={3} /> {t}
                  </li>
                ))}
              </ul>
              <button type="button" className="mt-6 min-h-[56px] w-full rounded-full bg-[#2a0613] text-[17px] font-bold text-white">
                Essayer 14 jours offerts
              </button>
            </div>
          </div>
        </Reveal>
      </section>

      <Wrap className="py-20">
        <Faq
          line={line}
          text="#3b0d1c"
          muted={muted}
          open="#b8173f"
          items={[
            { q: "Mes clients doivent créer un compte ?", a: "Non. Un prénom et un numéro de téléphone suffisent pour réserver." },
            { q: "Je peux bloquer des créneaux ?", a: "Oui : pauses, congés, jours fériés, en un geste depuis ton téléphone." },
            { q: "L'acompte est obligatoire ?", a: "C'est toi qui décides, prestation par prestation." },
            { q: "Je peux garder mes habitués par téléphone ?", a: "Bien sûr. Tu ajoutes leur rendez-vous toi-même, le créneau se ferme en ligne." },
            { q: "Un client peut annuler ?", a: "Oui, jusqu'au délai que tu fixes. Le créneau redevient libre aussitôt." },
            { q: "Ça marche si je travaille seul ?", a: "Oui, c'est le même prix, et tout se gère depuis ton téléphone." },
          ]}
        />
      </Wrap>
      <Final t={t} title="Ce soir, laisse-le se remplir." cta="Ouvrir mon agenda" />
      <Footer name="AgendaCoiff" url={url} logo={<LogoAgenda />} line={line} muted={muted} tagline="L'agenda en ligne des coiffeurs et des barbiers." />
    </div>
  );
}

/* ───────────────────────── 4. MenuFlash: the menu switches language ───────────────────────── */

const LANGS = [
  { w: "français", t: "La carte", d: ["Burrata, tomates anciennes", "Risotto aux cèpes", "Tarte au citron"] },
  { w: "anglais", t: "The menu", d: ["Burrata, heirloom tomatoes", "Porcini risotto", "Lemon tart"] },
  { w: "espagnol", t: "La carta", d: ["Burrata, tomates antiguos", "Risotto de boletus", "Tarta de limón"] },
  { w: "japonais", t: "メニュー", d: ["ブッラータとトマト", "ポルチーニのリゾット", "レモンタルト"] },
  { w: "allemand", t: "Die Karte", d: ["Burrata, alte Tomaten", "Steinpilzrisotto", "Zitronentarte"] },
];
const PRICES_MENU = [12, 19, 9];

/** Three plates seen from above, drawn. */
function Plate({ kind, className = "" }: { kind: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <circle cx="50" cy="50" r="48" fill="#fff8ee" />
      <circle cx="50" cy="50" r="36" fill="#f0e3d0" />
      {kind === 0 && (
        <>
          {[0, 60, 120, 180, 240, 300].map((a, i) => (
            <circle key={a} cx={50 + Math.cos((a * Math.PI) / 180) * 22} cy={50 + Math.sin((a * Math.PI) / 180) * 22} r="9" fill={i % 2 ? "#e5391f" : "#ffa51f"} />
          ))}
          <circle cx="50" cy="50" r="15" fill="#fffdf8" />
          <path d="M44 43c8-8 16 0 10 8-7 1-11-2-10-8Z" fill="#3f8f3a" />
        </>
      )}
      {kind === 1 && (
        <>
          <path d="M24 52c-2-18 14-29 29-27 17 2 27 15 23 30-3 14-16 22-30 20-13-2-21-10-22-23Z" fill="#f2c66d" />
          {[[38, 42], [58, 38], [62, 58], [43, 61]].map(([x, y]) => (
            <path key={x} d={`M${x - 9} ${y}c0-11 18-11 18 0h-6v7h-6v-7Z`} fill="#8a4a20" />
          ))}
          <path d="M50 48l4-6 3 7Z" fill="#3f8f3a" />
        </>
      )}
      {kind === 2 && (
        <>
          <path d="M50 76 22 38c16-13 40-13 56 0Z" fill="#ffd93b" />
          <path d="M22 38c16-13 40-13 56 0l-4 6c-14-10-34-10-48 0Z" fill="#c47a31" />
          <circle cx="50" cy="51" r="6" fill="#fffdf8" />
        </>
      )}
    </svg>
  );
}

function MenuHero() {
  const l = LANGS[useTick(LANGS.length, 1700)];
  return (
    <div className="mx-auto w-full max-w-[460px] rounded-[34px] bg-[#fff8ee] p-5 text-[#14110f] shadow-[0_40px_90px_-30px_rgba(0,0,0,0.6)]">
      <div className="flex h-[52px] items-center justify-between overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={l.t} initial={{ y: 46, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -46, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="text-[38px] font-bold tracking-[-0.05em]">
            {l.t}
          </motion.span>
        </AnimatePresence>
        <Globe className="size-6 text-[#d94800]" />
      </div>
      {l.d.map((name, i) => (
        <div key={i} className="flex items-center gap-4 border-t border-[#ead9c2] py-2.5">
          <Plate kind={i} className="size-[60px] shrink-0" />
          <span className="relative h-[44px] flex-1 overflow-hidden">
            <AnimatePresence initial={false}>
              <motion.span key={name} initial={{ rotateX: -90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} exit={{ rotateX: 90, opacity: 0 }} transition={{ duration: 0.32, delay: i * 0.09 }} className="absolute inset-0 flex items-center text-[17px] font-medium leading-tight">
                {name}
              </motion.span>
            </AnimatePresence>
          </span>
          <b className="text-[18px] tabular-nums">{PRICES_MENU[i]} €</b>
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
    <svg viewBox="-1 -1 23 23" className="size-full" aria-hidden>
      <rect x="-1" y="-1" width="23" height="23" rx="1.6" fill="#fff8ee" />
      {QR_CELLS.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill="#14110f" />
      ))}
      {[[0, 0], [14, 0], [0, 14]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <rect x={x + 0.5} y={y + 0.5} width="6" height="6" rx="1" fill="none" stroke="#14110f" />
          <rect x={x + 2} y={y + 2} width="3" height="3" rx="0.5" fill="#14110f" />
        </g>
      ))}
      <circle cx="10.5" cy="10.5" r="2.5" fill="#ff6a1a" />
    </svg>
  );
}

function QrZoom({ p }: { p: MotionValue<number> }) {
  // The QR only grows 3×; the orange then opens as a clipped circle, which stays cheap on a phone.
  const scale = useTransform(p, [0, 0.35, 0.55], [1, 1.1, 3]);
  const before = useTransform(p, [0.28, 0.4], [1, 0]);
  const clip = useTransform(p, (v) => `circle(${v < 0.36 ? 0 : 30 + Math.pow((v - 0.36) / 0.22, 2) * 1300}px at 50% 50%)`);
  const after = useTransform(p, [0.5, 0.64], [0, 1]);
  const lift = useTransform(p, [0.5, 0.7], [60, 0]);
  return (
    <div className="absolute inset-0 bg-[#14110f]">
      <motion.h2 style={{ opacity: before }} className="absolute inset-x-0 bottom-[calc(50%+155px)] px-5 text-center text-[52px] font-bold leading-[0.92] tracking-[-0.06em] text-[#fff8ee] sm:text-[96px]">
        Il scanne.
      </motion.h2>
      <motion.div style={{ scale }} className="absolute left-1/2 top-1/2 -ml-[125px] -mt-[125px] size-[250px]">
        <QrArt />
      </motion.div>
      <motion.div style={{ clipPath: clip }} className="absolute inset-0 bg-[#ff6a1a]" />
      <motion.div style={{ opacity: after, y: lift }} className="absolute inset-0 flex flex-col items-center justify-center gap-7 px-5 text-center text-[#14110f]">
        <div className="flex -space-x-7">
          {[0, 1, 2].map((k) => (
            <Plate key={k} kind={k} className="size-[136px] drop-shadow-xl sm:size-[230px]" />
          ))}
        </div>
        <h2 className="text-[52px] font-bold leading-[0.92] tracking-[-0.06em] sm:text-[110px]">Et la faim arrive.</h2>
        <p className="max-w-sm text-[19px] leading-snug">La carte s&apos;ouvre dans la langue du téléphone. Rien à télécharger.</p>
      </motion.div>
    </div>
  );
}

function SoldOut() {
  const [off, setOff] = useState(false);
  return (
    <div className="mx-auto w-full max-w-md rounded-[34px] bg-[#fff8ee] p-6 text-[#14110f]">
      <motion.div animate={{ filter: off ? "grayscale(1)" : "grayscale(0)", rotate: off ? 0 : 360, opacity: off ? 0.45 : 1 }} transition={{ duration: 0.7, ease: EASE }}>
        <Plate kind={1} className="mx-auto size-[230px]" />
      </motion.div>
      <div className="mt-5 flex items-center justify-between gap-4">
        <span>
          <b className={`block text-[22px] tracking-[-0.03em] ${off ? "line-through" : ""}`}>Risotto aux cèpes</b>
          <span className="text-[17px]">{off ? "Retiré de toutes les tables" : "Au menu ce soir"}</span>
        </span>
        <button type="button" role="switch" aria-checked={!off} aria-label="Risotto disponible" onClick={() => setOff((v) => !v)} className={`flex h-11 w-[76px] shrink-0 items-center rounded-full p-1 transition-colors ${off ? "justify-start bg-[#b9aa98]" : "justify-end bg-[#ff6a1a]"}`}>
          <motion.span layout className="size-9 rounded-full bg-white shadow" />
        </button>
      </div>
    </div>
  );
}

function MenuFlash({ price, url }: Props) {
  const line = "#3a322c";
  const muted = "#c4b5a5";
  const word = LANGS[useTick(LANGS.length, 1700)].w;
  const t: Theme = { bg: "#fff8ee", ink: "#14110f", muted: "#5f5346", line, accent: "#ff6a1a", on: "#14110f", panel: "#14110f", panelInk: "#fff8ee", display: "font-bold tracking-[-0.06em]", r: 20 };
  return (
    <div className={`${spaceGrotesk.className} bg-[#14110f] text-[#fff8ee]`}>
      <div className={`${HERO} bg-[#ff6a1a] text-[#14110f]`}>
        <div className="bg-[#14110f]">
          <Wrap className="flex items-center justify-between py-3">
            <LogoMenu />
            <Cta className="!min-h-[42px] rounded-[10px] bg-[#ff6a1a] !px-4 !text-[14px] text-[#14110f]">Créer mon menu</Cta>
          </Wrap>
        </div>
        <Wrap className="grid flex-1 content-evenly gap-6 py-6 lg:grid-cols-2 lg:items-center">
          <div>
            <h1 className="text-[56px] font-bold leading-[0.88] tracking-[-0.065em] sm:text-[104px]">
              Ta carte parle
              <span className="relative -mb-[0.1em] block h-[1.2em] overflow-hidden leading-[1.15] text-[#fff8ee]">
                <AnimatePresence initial={false}>
                  <motion.span key={word} initial={{ y: 70 }} animate={{ y: 0 }} exit={{ y: -70, opacity: 0 }} transition={{ duration: 0.45, ease: EASE }} className="absolute inset-x-0">
                    {word}.
                  </motion.span>
                </AnimatePresence>
              </span>
            </h1>
            <p className="mt-3 max-w-sm text-[18px] leading-snug">Un QR code sur la table. Douze langues dans l&apos;assiette.</p>
          </div>
          <MenuHero />
          <Cta className="w-full rounded-[16px] bg-[#14110f] text-[#fff8ee] lg:w-fit">
            Traduire ma carte <ArrowRight className="size-5" />
          </Cta>
        </Wrap>
      </div>

      <Marquee items={["Français", "English", "Español", "Deutsch", "日本語", "Italiano", "Português", "العربية"]} bg="#14110f" ink="#ff6a1a" className="text-[30px] font-bold tracking-[-0.04em]" />

      <Scene steps={2}>
        {(_, p) => <QrZoom p={p} />}
      </Scene>
      <Steps t={t} title="Photo. QR. Service." steps={[["Envoie une photo de ta carte", "On lit les plats, les prix, et on met tout en page."], ["Pose le QR sur les tables", "Imprimé sur un chevalet, en vitrine ou sur l'addition."], ["Change quand tu veux", "Chaque modification est en ligne immédiatement."]]} />

      <section className="py-20 sm:py-28">
        <Wrap className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <h2 className="text-[48px] font-bold leading-[0.92] tracking-[-0.06em] sm:text-[84px]">Plus de risotto ? Un geste.</h2>
            <p className="mt-4 max-w-md text-[19px] leading-snug" style={{ color: muted }}>
              Prix, plat du jour, rupture : tu changes en plein service, toutes les tables suivent. Essaie le bouton.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <SoldOut />
          </Reveal>
        </Wrap>
      </section>

      <Showcase
        t={t}
        items={[
          { title: "Un plat, douze façons de donner faim.", text: "Pas du mot à mot : une traduction pensée pour la cuisine. Change de langue.", bg: "#ffd93b", ink: "#14110f", demo: <Pick color="#ff6a1a" on="#14110f" options={[["Français", "Risotto crémeux aux cèpes, copeaux de parmesan, huile de noisette."], ["English", "Creamy porcini risotto, shaved parmesan, hazelnut oil."], ["Español", "Risotto cremoso de boletus, lascas de parmesano, aceite de avellana."], ["Deutsch", "Cremiges Steinpilzrisotto, gehobelter Parmesan, Haselnussöl."]]} /> },
          { title: "Les allergènes, sans la question gênante.", text: "Affichés plat par plat, dans la langue du client.", bg: "#2f6b3c", ink: "#fff8ee", demo: <Rows color="#2f6b3c" rows={[["Burrata, tomates anciennes", "Contient : lait"], ["Risotto aux cèpes", "Contient : lait, fruits à coque"], ["Tarte au citron", "Contient : gluten, œuf, lait"]]} /> },
          { title: "Tu sais ce qui fait envie.", text: "Les plats les plus regardés remontent. À toi de les mettre en avant.", bg: "#14110f", ink: "#fff8ee", demo: <Bars color="#ff6a1a" note="Exemple de plats ouverts sur une soirée" data={[["Tarte", 21], ["Soupe", 28], ["Burrata", 46], ["Risotto", 63]]} /> },
        ]}
      />
      <BeforeAfter t={t} title="Range l'imprimante." before={["Une réimpression à chaque nouveau prix", "Des mimes pour expliquer le boudin", "« Désolé, il n'y en a plus »"]} after={["Le prix change en deux secondes", "Chacun lit la carte dans sa langue", "Le plat épuisé disparaît tout seul"]} />
      <Calc t={t} title="Le prix du papier." label={(n) => `${n} changements de carte par an`} min={1} max={24} start={6} compute={(n) => n * 120} unit="euros d'impression évités par an" note="Hypothèse : 120 € par réimpression." />
      <section data-prix className="bg-[#fff8ee] py-20 text-[#14110f] sm:py-28">
        <Wrap className="max-w-3xl">
          <Reveal>
            <h2 className="text-center text-[46px] font-bold tracking-[-0.06em] sm:text-[76px]">L&apos;addition</h2>
            <ul className="mt-8 text-[19px]">
              {["12 langues", "QR codes illimités", "Mises à jour en direct", "Allergènes affichés"].map((t) => (
                <li key={t} className="flex items-baseline gap-2 py-2.5">
                  {t} <span className="flex-1 border-b-2 border-dotted border-[#c4b5a5]" /> offert
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-end justify-between border-t-4 border-[#14110f] pt-5">
              <span className="text-[22px] font-bold">Par mois</span>
              <span className="text-[92px] font-bold leading-[0.8] tracking-[-0.07em] text-[#d94800]">{price} €</span>
            </div>
            <button type="button" className="mt-9 min-h-[58px] w-full rounded-[16px] bg-[#14110f] text-[18px] font-bold text-[#fff8ee]">
              Créer mon menu
            </button>
            <p className="mt-3 text-center text-[15px]">Sans engagement</p>
          </Reveal>
        </Wrap>
      </section>

      <Wrap className="py-20">
        <Faq
          line={line}
          text="#fff8ee"
          muted={muted}
          open="#ff6a1a"
          items={[
            { q: "Mes clients doivent télécharger une appli ?", a: "Non. Ils scannent le QR code avec l'appareil photo et la carte s'ouvre." },
            { q: "La traduction est fiable ?", a: "Elle est faite pour la cuisine, et tu peux corriger n'importe quel plat dans n'importe quelle langue." },
            { q: "Je garde ma carte papier ?", a: "Si tu veux : les deux vont très bien ensemble." },
            { q: "Je peux mettre mes propres photos ?", a: "Oui, plat par plat. Sans photo, la carte reste belle aussi." },
            { q: "Ça marche pour plusieurs restaurants ?", a: "Oui, chaque adresse a sa carte, ses QR codes et son abonnement." },
            { q: "Et si le wifi est mauvais ?", a: "La carte est très légère : elle s'ouvre avec une simple connexion mobile." },
          ]}
        />
      </Wrap>
      <Final t={t} title="À table, tout le monde." cta="Traduire ma carte" />
      <Footer name="MenuFlash" url={url} logo={<LogoMenu />} line={line} muted={muted} tagline="La carte de ton restaurant, dans la langue de chaque client." />
    </div>
  );
}

/* ───────────────────────── 5. CoachPlan: load the bar ───────────────────────── */

const SESSION = [
  ["Squat", "4 × 8", "60 kg"],
  ["Développé couché", "4 × 10", "45 kg"],
  ["Rowing haltère", "3 × 12", "18 kg"],
  ["Gainage", "3 × 45 s", ""],
];

function CoachHero() {
  const t = useTick(7, 850);
  const done = Math.min(t, 4);
  const C = 2 * Math.PI * 44;
  return (
    <div className="mx-auto w-full max-w-[430px]">
      <div className="relative mx-auto size-[220px] sm:size-[290px]">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r="44" fill="none" stroke="#2b2540" strokeWidth="11" />
          <motion.circle cx="50" cy="50" r="44" fill="none" stroke="#c6ff3d" strokeWidth="11" strokeDasharray={C} initial={false} animate={{ strokeDashoffset: C * (1 - done / 4) }} transition={{ type: "spring", stiffness: 90, damping: 18 }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.b key={done} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className="text-[46px] font-black italic leading-none tracking-[-0.05em] sm:text-[64px]">
            {done * 25}%
          </motion.b>
          <span className="text-[15px] text-[#c9c2dd]">Séance de Sarah</span>
        </div>
      </div>
      <ul className="mt-5 space-y-1.5">
        {SESSION.map(([n, r, k], i) => {
          const ok = i < done;
          return (
            <motion.li key={n} initial={false} animate={{ backgroundColor: ok ? "#c6ff3d" : "#1c172c", color: ok ? "#0c0a14" : "#ffffff" }} transition={{ duration: 0.25 }} className="flex h-[46px] items-center gap-3 rounded-[10px] px-4 text-[16px]">
              <b className="flex-1">{n}</b>
              <span className="tabular-nums">{r}</span>
              <span className="w-12 text-right font-bold tabular-nums">{k}</span>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

const PLATES = [
  { h: 200, w: 26, c: "#c6ff3d" },
  { h: 172, w: 22, c: "#8b5cff" },
  { h: 140, w: 18, c: "#ff4d6d" },
  { h: 104, w: 14, c: "#ffffff" },
];
const LOADS = [20, 60, 90, 110, 120];

function Barbell({ n }: { n: number }) {
  return (
    <div className="relative flex h-[220px] w-full items-center justify-center">
      <span className="absolute inset-x-0 h-3 rounded-full bg-[#8d86a3]" />
      {[-1, 1].map((side) => (
        <div key={side} className={`relative flex flex-1 items-center gap-1 ${side < 0 ? "flex-row-reverse pl-3 pr-[52px]" : "pl-[52px] pr-3"}`}>
          <span className="h-9 w-2.5 rounded-sm bg-[#c9c2dd]" />
          {PLATES.map((pl, i) => (
            <motion.span key={i} initial={false} animate={i < n ? { x: 0, opacity: 1 } : { x: side * 190, opacity: 0 }} transition={{ type: "spring", stiffness: 240, damping: 22 }} className="shrink-0 rounded-[6px]" style={{ height: pl.h, width: pl.w, background: pl.c }} />
          ))}
        </div>
      ))}
    </div>
  );
}

function CoachPlan({ price, url }: Props) {
  const line = "#2b2540";
  const muted = "#c9c2dd";
  const t: Theme = { bg: "#0c0a14", ink: "#ffffff", muted, line, accent: "#c6ff3d", on: "#0c0a14", panel: "#5b2ee6", panelInk: "#ffffff", display: "font-black uppercase italic tracking-[-0.05em]", r: 14 };
  return (
    <div className={`${archivo.className} bg-[#0c0a14] text-white`}>
      <div className={HERO}>
        <Wrap className="flex items-center justify-between py-4">
          <LogoCoach />
          <Cta className="!min-h-[42px] rounded-full bg-[#c6ff3d] !px-4 !text-[14px] text-[#0c0a14]">Essayer</Cta>
        </Wrap>
        <Wrap className="grid flex-1 content-evenly gap-6 pb-6 lg:grid-cols-2 lg:items-center">
          <h1 className="text-[54px] font-black uppercase italic leading-[0.84] tracking-[-0.05em] sm:text-[104px]">
            Tu coaches. <span className="text-[#c6ff3d]">L&apos;IA écrit.</span>
          </h1>
          <CoachHero />
          <Cta className="w-full rounded-full bg-[#c6ff3d] text-[#0c0a14] lg:w-fit">
            Créer un programme <ArrowRight className="size-5" />
          </Cta>
        </Wrap>
      </div>

      <Marquee items={["Musculation", "Course", "Yoga", "Boxe", "Mobilité", "Remise en forme"]} bg="#c6ff3d" ink="#0c0a14" className="text-[30px] font-black uppercase italic tracking-[-0.03em]" />

      <Scene steps={5} className="bg-[#5b2ee6]">
        {(s) => (
          <div className="flex h-full flex-col justify-center gap-6">
            <Wrap>
              <h2 className="text-[42px] font-black uppercase italic leading-[0.88] tracking-[-0.05em] sm:text-[88px]">Chaque semaine, un peu plus lourd.</h2>
            </Wrap>
            <Barbell n={s} />
            <Wrap className="flex items-end justify-between">
              <motion.p key={s} initial={{ y: 26, opacity: 0.2 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.3, ease: EASE }} className="whitespace-nowrap text-[min(25vw,100px)] font-black italic leading-[0.8] tracking-[-0.07em] text-[#c6ff3d] sm:text-[200px]">
                {LOADS[s]}
                <span className="text-[38px] tracking-[-0.03em]"> kg</span>
              </motion.p>
              <p className="pb-1 text-right text-[17px] leading-tight">
                <b className="block whitespace-nowrap text-[20px] sm:text-[24px]">Semaine {[1, 6, 14, 24, 36][s]}</b>
                exemple de suivi
              </p>
            </Wrap>
          </div>
        )}
      </Scene>
      <Steps t={t} title="Nouveau client, programme envoyé." steps={[["Ajoute ton client", "Objectif, niveau, blessures, matériel. Une minute."], ["Valide la semaine", "L'IA propose, tu ajustes ce que tu veux."], ["Suis ses séances", "Charges, ressenti, régularité : tout remonte chez toi."]]} />

      <section className="overflow-hidden py-20 sm:py-28">
        <Wrap className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <h2 className="text-[46px] font-black uppercase italic leading-[0.86] tracking-[-0.05em] sm:text-[84px]">
              Une phrase. <span className="text-[#c6ff3d]">Une semaine de séances.</span>
            </h2>
          </Reveal>
          <PromptToWeek />
        </Wrap>
      </section>

      <Showcase
        t={t}
        items={[
          { title: "À chacun son programme.", text: "Change l'objectif, la séance se réécrit.", bg: "#c6ff3d", ink: "#0c0a14", demo: <Pick color="#5b2ee6" options={[["Force", "Squat 5 × 5 à 80 %. Repos 3 minutes. Développé couché 5 × 5. Tirage lourd 4 × 6."], ["Perte de poids", "Circuit de 25 minutes : fentes, pompes, rameur, gainage. 40 s d'effort, 20 s de repos."], ["Reprise", "Mobilité 10 minutes. Squat au poids du corps 3 × 10. Marche rapide 20 minutes."]]} /> },
          { title: "Ton client coche. Tu vois.", text: "Une séance ratée, une douleur, un record : tu réagis avant la prochaine.", bg: "#1c172c", ink: "#ffffff", demo: <Chat tint="#c6ff3d" msgs={[[true, "Séance finie. Genou un peu sensible sur les fentes."], [false, "Bien joué Sarah ! Je remplace les fentes par du hip thrust jeudi."], [true, "Top, merci coach"]]} /> },
          { title: "Les progrès se voient.", text: "De quoi garder tes clients motivés, chiffres à l'appui.", bg: "#5b2ee6", ink: "#ffffff", demo: <Bars color="#5b2ee6" note="Exemple de charge au squat, en kg" data={[["S1", 40], ["S4", 50], ["S8", 62], ["S12", 75], ["S16", 85]]} /> },
        ]}
      />
      <BeforeAfter t={t} title="Lâche Excel. Prends les haltères." before={["Des programmes copiés le dimanche soir", "Des vocaux perdus sur WhatsApp", "Des paiements à réclamer un par un"]} after={["Une semaine complète en quelques minutes", "Chaque échange au bon endroit", "Des abonnements prélevés tout seuls"]} />
      <Calc t={t} title="Ton business, en chiffres." label={(n) => `${n} clients suivis en ligne`} min={1} max={60} start={15} compute={(n) => n * 60} unit="euros d'abonnements par mois" note="Simulation avec un suivi facturé 60 € par mois, hors charges." />
      <section data-prix className="overflow-hidden bg-[#c6ff3d] py-20 text-[#0c0a14] sm:py-28">
        <Wrap className="flex flex-col items-center text-center">
          <motion.div initial="off" whileInView="on" viewport={{ once: true, amount: 0.3 }}>
          <motion.div variants={{ off: { x: -340, rotate: -300 }, on: { x: 0, rotate: 0 } }} transition={{ duration: 1.1, ease: EASE }} className="relative flex aspect-square w-[320px] items-center justify-center rounded-full bg-[#0c0a14] text-white sm:w-[420px]">
            <span className="absolute inset-4 rounded-full border-[3px] border-[#3b3355]" />
            <span className="absolute inset-9 rounded-full border-[3px] border-[#3b3355]" />
            <span className="relative">
              <b className="block text-[104px] font-black italic leading-[0.85] tracking-[-0.07em] sm:text-[140px]">{price} €</b>
              <span className="mt-3 block text-[18px]">par mois, clients illimités</span>
            </span>
          </motion.div>
          </motion.div>
          <button type="button" className="mt-10 min-h-[58px] w-full max-w-sm rounded-full bg-[#0c0a14] text-[18px] font-bold text-white">
            Commencer gratuitement
          </button>
          <p className="mt-3 text-[16px]">Tes 3 premiers clients offerts</p>
        </Wrap>
      </section>

      <Wrap className="py-20">
        <Faq
          line={line}
          text="#ffffff"
          muted={muted}
          open="#c6ff3d"
          items={[
            { q: "Mes clients doivent installer une appli ?", a: "Non : ils reçoivent un lien et retrouvent leurs séances directement sur leur téléphone." },
            { q: "Je garde la main sur les programmes ?", a: "Toujours. L'IA fait une proposition, c'est toi qui valides chaque séance." },
            { q: "Comment je suis payé ?", a: "Les abonnements de tes clients sont prélevés chaque mois et versés sur ton compte bancaire." },
            { q: "L'IA connaît mes exercices ?", a: "Tu ajoutes les tiens, avec tes consignes. Elle pioche dedans en priorité." },
            { q: "Je peux mettre mon logo ?", a: "Oui, tes clients voient ton nom, ton logo et tes couleurs." },
            { q: "Et si un client arrête ?", a: "Tu archives son dossier. L'historique reste, le prélèvement s'arrête." },
          ]}
        />
      </Wrap>
      <Final t={t} title="Allez. Dernière série." cta="Créer un programme" />
      <Footer name="CoachPlan" url={url} logo={<LogoCoach />} line={line} muted={muted} tagline="Les programmes, le suivi et les paiements des coachs sportifs." />
    </div>
  );
}

function PromptToWeek() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.4 });
  const week = [["Lun", "Bas du corps", 90], ["Mar", "Repos", 28], ["Mer", "Haut du corps", 76], ["Jeu", "Cardio doux", 44], ["Ven", "Full body", 100]] as const;
  return (
    <div ref={ref}>
      <p className="min-h-[92px] rounded-[20px] bg-white p-5 text-[18px] font-medium leading-snug text-[#0c0a14]">{seen && <Typed text="Sarah, débutante, 3 séances par semaine, genou fragile." />}</p>
      <div className="mt-4 space-y-2">
        {week.map(([d, n, w], i) => (
          <div key={d} className="flex items-center gap-3">
            <span className="w-9 text-[15px] text-[#c9c2dd]">{d}</span>
            <span className="h-[46px] flex-1">
              <motion.span initial={{ width: "0%" }} animate={seen ? { width: `${w}%` } : undefined} transition={{ delay: 1.7 + i * 0.12, duration: 0.6, ease: EASE }} className={`flex h-full items-center overflow-visible whitespace-nowrap rounded-[10px] text-[16px] font-bold ${w > 40 ? "bg-[#c6ff3d] text-[#0c0a14]" : "bg-[#2b2540] text-white"}`}>
                <span className="px-3.5">{n}</span>
              </motion.span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── 6. AnnonceImmo: the AI reads the room ───────────────────────── */

const ROOM_TAGS = [
  { x: 25, y: 20, t: "Plein sud", s: "Baigné de lumière," },
  { x: 74, y: 30, t: "Balcon", s: "ouvert sur son balcon," },
  { x: 40, y: 86, t: "Parquet", s: "parquet d'origine," },
];

function RoomArt() {
  return (
    <svg viewBox="0 0 400 330" preserveAspectRatio="xMidYMid slice" className="size-full" aria-hidden>
      <rect width="400" height="330" fill="#f1dcc0" />
      <path d="M0 235h400v95H0Z" fill="#b87842" />
      <path d="M0 262h400M0 294h400M70 235 30 330M150 235l-20 95M235 235l10 95M320 235l40 95" stroke="#96592a" strokeWidth="2" />
      <rect x="36" y="34" width="116" height="201" fill="#fff8ec" />
      <rect x="44" y="42" width="47" height="193" fill="#9fd3e0" />
      <rect x="97" y="42" width="47" height="193" fill="#9fd3e0" />
      <path d="M44 170q24-30 47-8v73H44ZM97 160q26-24 47 6v69H97Z" fill="#3f7d62" />
      <path d="M44 42h47v40H44ZM97 42h47v40H97Z" fill="#ffe59a" opacity=".75" />
      <path d="M44 235h100l80 95H70Z" fill="#ffe3a3" opacity=".55" />
      <rect x="252" y="50" width="104" height="185" fill="#fff8ec" />
      <rect x="260" y="58" width="88" height="177" fill="#bfe3ea" />
      <path d="M260 175h88M268 175v60M282 175v60M296 175v60M310 175v60M324 175v60M338 175v60" stroke="#0f3d3e" strokeWidth="3" />
      <rect x="172" y="70" width="58" height="72" fill="#0f3d3e" />
      <circle cx="201" cy="106" r="17" fill="#e07b39" />
      <path d="M160 208q0-20 20-20h92q20 0 20 20v46H160Z" fill="#1c6a64" />
      <path d="M150 218q14-8 20 6v18h112v-18q6-14 20-6v44H150Z" fill="#0f3d3e" />
      <path d="M160 262v12M292 262v12" stroke="#3a2412" strokeWidth="5" />
    </svg>
  );
}

function RoomHero() {
  const t = useTick(6, 1150);
  const n = Math.min(t, 3);
  return (
    <div className="mx-auto w-full max-w-[560px]">
      <div className="relative aspect-[400/330] overflow-hidden rounded-[6px]">
        <RoomArt />
        {t < 4 && <motion.span key={t} initial={{ top: "-10%" }} animate={{ top: "105%" }} transition={{ duration: 1.1, ease: "linear" }} className="absolute inset-x-0 h-1 bg-white shadow-[0_0_24px_8px_rgba(255,255,255,0.8)]" />}
        <AnimatePresence>
          {ROOM_TAGS.slice(0, n).map((g) => (
            <motion.span key={g.t} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 20 }} className="absolute flex items-center gap-2 rounded-full bg-[#0f3d3e] px-3.5 py-2 text-[15px] font-semibold text-white" style={{ left: `${g.x}%`, top: `${g.y}%`, x: "-50%", y: "-50%" }}>
              <span className="size-2 rounded-full bg-[#ffcf70]" /> {g.t}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
      <p className={`${newsreader.className} mt-4 min-h-[96px] text-[26px] leading-[1.16] tracking-[-0.02em] sm:text-[32px]`}>
        {n === 0 && <span className="text-[#6d7f7c]">L&apos;IA regarde ta photo…</span>}
        {ROOM_TAGS.slice(0, n).map((g) => (
          <motion.span key={g.s} initial={{ opacity: 0, filter: "blur(6px)" }} animate={{ opacity: 1, filter: "blur(0px)" }}>
            {g.s}{" "}
          </motion.span>
        ))}
        {t >= 4 && (
          <motion.em initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[#a8481a]">
            un séjour où l&apos;on se voit déjà.
          </motion.em>
        )}
      </p>
    </div>
  );
}

const FLOORS = [
  { k: "Rez-de-jardin", t: "Un jardin pour les dimanches, la ville à deux rues." },
  { k: "2e étage", t: "Trois chambres, et enfin une vraie cuisine." },
  { k: "4e étage", t: "Balcon plein sud. Le café s'y prend toute l'année." },
  { k: "Sous les toits", t: "Un studio, une verrière, tout le ciel." },
];

function Building({ lit }: { lit: number }) {
  const rows = [3, 2, 1, 0];
  return (
    <svg viewBox="0 0 240 330" className="h-full" aria-hidden>
      <path d="M22 78 54 20h132l32 58Z" fill="#2c5a5b" />
      <rect x="22" y="78" width="196" height="252" fill="#efdcbf" />
      {rows.map((floor, r) => {
        const y = r === 0 ? 34 : 96 + (r - 1) * 80;
        const on = floor === lit;
        return (
          <g key={floor}>
            {(r === 0 ? [82, 126] : [42, 101, 160]).map((x) => (
              <motion.rect key={x} x={x} y={y} width={r === 0 ? 32 : 38} height={r === 0 ? 34 : 54} rx="2" initial={false} animate={{ fill: on ? "#ffcf4d" : "#123536" }} transition={{ duration: 0.35 }} />
            ))}
            {r > 0 && <path d={`M30 ${y + 60}h180`} stroke="#0f3d3e" strokeWidth="4" />}
          </g>
        );
      })}
    </svg>
  );
}

function AnnonceImmo({ price, url }: Props) {
  const line = "#dccfb9";
  const muted = "#4f625f";
  const t: Theme = { bg: "#f8f1e4", ink: "#0f3d3e", muted, line, accent: "#a8481a", on: "#fff6e8", panel: "#0f3d3e", panelInk: "#f8f1e4", display: `${newsreader.className} tracking-[-0.04em]`, r: 8 };
  return (
    <div className={`${interTight.className} bg-[#f8f1e4] text-[#0f3d3e]`}>
      <div className={HERO}>
        <Wrap className="flex items-center justify-between py-4">
          <LogoImmo />
          <Cta className="!min-h-[42px] rounded-[8px] bg-[#0f3d3e] !px-4 !text-[14px] text-white">Essayer</Cta>
        </Wrap>
        <Wrap className="grid flex-1 content-evenly gap-5 pb-6 lg:grid-cols-2 lg:items-center">
          <h1 className={`${newsreader.className} text-[54px] leading-[0.92] tracking-[-0.045em] sm:text-[96px]`}>
            Une photo. <em className="text-[#a8481a]">L&apos;annonce est écrite.</em>
          </h1>
          <RoomHero />
          <Cta className="w-full rounded-[10px] bg-[#0f3d3e] text-white lg:w-fit">
            Écrire ma première annonce <ArrowRight className="size-5" />
          </Cta>
        </Wrap>
      </div>

      <Marquee items={["Appartements", "Maisons", "Lofts", "Terrains", "Locaux", "Locations"]} bg="#ffcf70" ink="#0f3d3e" className={`${newsreader.className} text-[28px] italic`} />

      <Scene steps={4} className="bg-[#0f3d3e] text-[#f8f1e4]">
        {(s) => (
          <Wrap className="flex h-full flex-col justify-end gap-6 lg:grid lg:grid-cols-2 lg:items-end">
            <div className="flex min-h-[210px] flex-col justify-center lg:self-center">
              <p className="text-[18px] text-[#ffcf70]">{FLOORS[s].k}</p>
              <motion.h2 key={s} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} className={`${newsreader.className} mt-2 text-[40px] leading-[1] tracking-[-0.035em] sm:text-[68px]`}>
                {FLOORS[s].t}
              </motion.h2>
            </div>
            <div className="flex h-[50svh] justify-center">
              <Building lit={s} />
            </div>
          </Wrap>
        )}
      </Scene>
      <Showcase
        t={t}
        items={[
          { title: "Le ton de ton agence.", text: "Sobre, chaleureux ou haut de gamme. Choisis, la même photo raconte autre chose.", bg: "#ffcf70", ink: "#0f3d3e", demo: <Pick color="#0f3d3e" options={[["Sobre", "Séjour de 28 m² exposé plein sud, ouvert sur balcon. Parquet ancien. Deux chambres sur cour."], ["Chaleureux", "On y prend le café au soleil dès le matin. Le salon s'ouvre sur le balcon, les chambres dorment au calme."], ["Haut de gamme", "Une lumière traversante, un parquet d'origine préservé, un balcon filant : une adresse rare."]]} /> },
          { title: "Rien d'oublié.", text: "Les mentions attendues sont rassemblées et placées au bon endroit. Tu relis, tu publies.", bg: "#0f3d3e", ink: "#f8f1e4", demo: <Rows color="#a8481a" rows={[["Surface et pièces", "68 m², trois pièces"], ["Diagnostic énergie", "Classe C, indiquée"], ["Honoraires", "Précisés en bas d'annonce"], ["Charges", "Montant annuel affiché"]]} /> },
        ]}
      />

      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal>
            <h2 className={`${newsreader.className} max-w-3xl text-[46px] leading-[0.96] tracking-[-0.04em] sm:text-[80px]`}>Et l&apos;acheteur de Londres comprend aussi.</h2>
          </Reveal>
          <TwoLanguages />
        </Wrap>
      </section>

      <Steps t={t} title="Du mandat à l'annonce." steps={[["Dépose tes photos", "Elles restent privées, dans ton espace."], ["Ajoute trois infos", "Surface, étage, quartier : l'IA s'occupe du reste."], ["Copie, publie", "Le texte est prêt pour tes portails habituels."]]} />
      <BeforeAfter t={t} title="Oublie « lumineux et fonctionnel »." before={["Trente minutes devant une page blanche", "Les mêmes cinq adjectifs partout", "La version anglaise, un autre jour"]} after={["Un premier texte en quelques secondes", "Une phrase propre à chaque bien", "Le français et l'anglais ensemble"]} />
      <Calc t={{ ...t, accent: "#ffcf70" }} title="Du temps pour tes visites." label={(n) => `${n} annonces par mois`} min={2} max={60} start={20} compute={(n) => (n * 30) / 60} unit="heures libérées chaque mois" note="Hypothèse : 30 minutes gagnées par annonce." />
      <section data-prix className="bg-[#e07b39] px-5 pb-24 pt-0 text-[#0f3d3e]">
        <div className="mx-auto flex h-16 max-w-[300px] justify-between">
          <span className="w-1.5 bg-[#0f3d3e]" />
          <span className="w-1.5 bg-[#0f3d3e]" />
        </div>
        <motion.div initial={{ rotate: -7 }} whileInView={{ rotate: [-7, 5, -3, 1.5, 0] }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 1.8 }} style={{ transformOrigin: "50% 0%" }} className="mx-auto max-w-md bg-[#f8f1e4] p-7 text-center">
          <p className="bg-[#0f3d3e] py-3 text-[24px] font-bold text-white">À saisir</p>
          <p className={`${newsreader.className} mt-6 text-[104px] leading-[0.85] tracking-[-0.06em]`}>{price} €</p>
          <p className="mt-3 text-[18px]">par mois, annonces illimitées</p>
          <ul className="mt-6 space-y-2.5 text-left text-[17px]">
            {["Français et anglais", "Prête pour tes portails habituels", "Le ton de ton agence, gardé"].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <Check className="size-5 text-[#a8481a]" strokeWidth={3} /> {t}
              </li>
            ))}
          </ul>
          <button type="button" className="mt-7 min-h-[56px] w-full rounded-[10px] bg-[#0f3d3e] text-[17px] font-bold text-white">
            Écrire 5 annonces offertes
          </button>
          <p className="mt-3 text-[15px]" style={{ color: muted }}>
            Sans engagement
          </p>
        </motion.div>
      </section>

      <Wrap className="py-20">
        <Faq
          line={line}
          text="#0f3d3e"
          muted={muted}
          open="#a8481a"
          items={[
            { q: "Je peux modifier l'annonce ?", a: "Chaque phrase est modifiable, et tu peux demander une autre version en un clic." },
            { q: "Ça marche pour la location ?", a: "Oui, vente comme location, appartement comme maison ou local." },
            { q: "Mes photos sont partagées ?", a: "Jamais. Elles restent dans ton espace et ne servent qu'à rédiger tes annonces." },
            { q: "L'IA peut se tromper ?", a: "Oui, c'est pourquoi tu relis toujours. Chaque information reste modifiable avant publication." },
            { q: "Toute l'agence peut l'utiliser ?", a: "Oui, l'abonnement couvre l'agence, avec un ton commun à tous." },
            { q: "Combien de photos faut-il ?", a: "Une suffit pour commencer. Avec cinq, le texte devient bien plus précis." },
          ]}
        />
      </Wrap>
      <Final t={t} title="La prochaine se vend en une phrase." cta="Écrire ma première annonce" />
      <Footer name="AnnonceImmo" url={url} logo={<LogoImmo />} line={line} muted={muted} tagline="Les annonces immobilières écrites à partir de tes photos." />
    </div>
  );
}

function TwoLanguages() {
  const [en, setEn] = useState(false);
  const text = en ? "Sun-drenched and open to its own south-facing balcony: the living room you can already picture yourself in." : "Baigné de lumière, ouvert sur son balcon plein sud : le séjour où l'on se voit déjà.";
  return (
    <div className="mt-9 max-w-3xl">
      <div className="inline-flex rounded-full bg-[#e9dcc5] p-1">
        {["Français", "English"].map((l, i) => (
          <button key={l} type="button" aria-pressed={en === !!i} onClick={() => setEn(!!i)} className="relative min-h-[46px] px-6 text-[17px] font-semibold">
            {en === !!i && <motion.span layoutId="immo-lang" className="absolute inset-0 rounded-full bg-[#0f3d3e]" />}
            <span className={`relative ${en === !!i ? "text-white" : ""}`}>{l}</span>
          </button>
        ))}
      </div>
      <p className={`${newsreader.className} mt-6 min-h-[190px] text-[34px] leading-[1.12] tracking-[-0.025em] sm:text-[48px]`}>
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
