"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Archivo, Bricolage_Grotesque, Fraunces, Inter_Tight, Newsreader, Space_Grotesk } from "next/font/google";
import { ArrowRight, Bell, Check, ChevronDown, Clock, Globe, Languages, Lock, MessageSquare, QrCode, Send, ShieldCheck, Sparkles, Star, Zap } from "lucide-react";

// The six sites the simulation "launches". Each one is built like a real
// product site: its own logo, typeface, palette, layout and live product demo,
// full width, on phone and computer. Product facts only: no invented
// customers, reviews or figures about users.

const interTight = Inter_Tight({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], preload: false });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], preload: false });
const fraunces = Fraunces({ subsets: ["latin"], weight: ["400", "500", "600", "700"], style: ["normal", "italic"], preload: false });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "600", "700"], preload: false });
const archivo = Archivo({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800", "900"], preload: false });
const newsreader = Newsreader({ subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"], preload: false });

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
        <rect width="32" height="32" rx="9" fill="#1d4ed8" />
        <path d="M10 8h8l4 4v12a1 1 0 0 1-1 1H10a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" fill="#fff" />
        <path d="M18 8v4h4" fill="#bfdbfe" />
        <path d="M12.5 19.5a3.6 3.6 0 1 0 1.2-3.4" stroke="#1d4ed8" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="m12.2 14.6.9 2.2 2.2-.7" stroke="#1d4ed8" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`text-[19px] font-bold tracking-[-0.03em] ${light ? "text-white" : "text-[#0b1220]"}`}>
        relance<span className="text-[#2563eb]">facture</span>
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

/* ───────────────────────── 1. RelanceFacture ───────────────────────── */

function RelanceDemo() {
  const step = useTick(4, 1800);
  const rows = [
    { c: "Studio Lumen", n: "F-2026-118", a: "1 200,00 €" },
    { c: "Atelier Nord", n: "F-2026-121", a: "680,00 €" },
    { c: "Maison Clé", n: "F-2026-124", a: "2 450,00 €" },
  ];
  const status = (i: number) => {
    if (i === 0) return step >= 1 ? "paid" : "late";
    if (i === 1) return step >= 2 ? "sent" : "late";
    return step >= 3 ? "paid" : "planned";
  };
  const chip = {
    paid: { t: "Payée", bg: "#dcfce7", c: "#166534" },
    late: { t: "En retard · 12 j", bg: "#fee2e2", c: "#991b1b" },
    sent: { t: "Relance envoyée", bg: "#dbeafe", c: "#1d4ed8" },
    planned: { t: "Relance J+7 prévue", bg: "#f1f5f9", c: "#475569" },
  } as const;
  const cashed = 1200 * (step >= 1 ? 1 : 0) + 2450 * (step >= 3 ? 1 : 0);
  return (
    <div className="relative">
      <div className="overflow-hidden rounded-[20px] border border-[#e2e8f0] bg-white shadow-[0_50px_100px_-40px_rgba(29,78,216,0.45)]">
        <div className="flex items-center justify-between border-b border-[#eef2f7] px-5 py-4">
          <div>
            <p className="text-[12px] font-medium text-[#64748b]">Encaissé ce mois</p>
            <motion.p key={cashed} initial={{ opacity: 0.4, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-[26px] font-bold tracking-[-0.03em] text-[#0b1220]">
              {cashed.toLocaleString("fr-FR")},00 €
            </motion.p>
          </div>
          <span className="hidden rounded-full bg-[#eff6ff] px-3 py-1.5 text-[12px] font-semibold text-[#1d4ed8] sm:inline">Relances actives</span>
        </div>
        <div className="divide-y divide-[#f1f5f9]">
          {rows.map((r, i) => {
            const s = chip[status(i)];
            return (
              <div key={r.n} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-[#0b1220]">{r.c}</p>
                  <p className="text-[12px] text-[#94a3b8]">{r.n}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="hidden text-[14px] font-semibold tabular-nums text-[#0b1220] sm:inline">{r.a}</span>
                  <motion.span key={s.t} initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-full px-2.5 py-1 text-[12px] font-semibold" style={{ background: s.bg, color: s.c }}>
                    {s.t}
                  </motion.span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <AnimatePresence>
        {(step === 1 || step === 3) && (
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute -bottom-6 right-3 flex items-center gap-3 rounded-[16px] bg-[#0b1220] px-4 py-3 text-white shadow-2xl sm:-right-6"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-[#22c55e]">
              <Check className="size-4" strokeWidth={3} />
            </span>
            <span className="text-[13px]">
              <b>Paiement reçu</b>
              <br />
              <span className="text-white/70">{step === 1 ? "Studio Lumen · 1 200 €" : "Maison Clé · 2 450 €"}</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RelanceFacture({ price, url }: Props) {
  const ink = "#0b1220";
  const muted = "#5b6475";
  const line = "#e6eaf0";
  return (
    <div className={`${interTight.className} bg-white text-[#0b1220]`}>
      <div className="relative overflow-hidden bg-[radial-gradient(120%_80%_at_50%_0%,#e8efff_0%,#ffffff_60%)]">
        <Wrap className="flex items-center justify-between py-5">
          <LogoRelance />
          <nav className="hidden items-center gap-8 text-[14px] font-medium text-[#475569] md:flex">
            <span>Produit</span>
            <span>Tarifs</span>
            <span>FAQ</span>
          </nav>
          <span className="rounded-full bg-[#0b1220] px-4 py-2 text-[13px] font-semibold text-white">Essai gratuit</span>
        </Wrap>
        <Wrap className="pb-20 pt-10 text-center sm:pt-16">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#dbe4ff] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#1d4ed8]">
              <Sparkles className="size-3.5" /> Nouveau : relances par SMS
            </span>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className="mx-auto mt-6 max-w-3xl text-[40px] font-bold leading-[1.02] tracking-[-0.045em] sm:text-[64px]">
              Tes factures impayées se relancent <span className="text-[#2563eb]">toutes seules.</span>
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="mx-auto mt-5 max-w-xl text-[17px] leading-relaxed" style={{ color: muted }}>
              Importe tes factures, choisis le ton. RelanceFacture écrit à tes clients au bon moment, par e-mail et SMS, avec un lien de paiement, jusqu&apos;à ce que tu sois payé.
            </p>
          </Reveal>
          <Reveal delay={0.24} className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <span className="flex items-center gap-2 rounded-[12px] bg-[#2563eb] px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_14px_30px_-10px_rgba(37,99,235,0.7)]">
              Essayer 14 jours gratuits <ArrowRight className="size-4" />
            </span>
            <span className="text-[13px]" style={{ color: muted }}>
              Sans carte bancaire · prêt en 2 minutes
            </span>
          </Reveal>
          <Reveal delay={0.3} className="mx-auto mt-14 max-w-2xl text-left">
            <RelanceDemo />
          </Reveal>
        </Wrap>
      </div>

      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal className="max-w-2xl">
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#2563eb]">Le problème</p>
            <h2 className="mt-3 text-[32px] font-bold leading-[1.08] tracking-[-0.035em] sm:text-[44px]">Courir après ton argent, c&apos;est du temps que tu ne factures pas.</h2>
          </Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              { i: Clock, t: "Plus de rappels oubliés", d: "J+1 cordial, J+7 ferme, J+15 mise en demeure : la séquence tourne sans toi." },
              { i: Send, t: "E-mail et SMS", d: "Les relances partent de ton adresse, avec ta signature. Ton client ne voit pas la machine." },
              { i: Zap, t: "Payé en un clic", d: "Chaque relance contient un lien de paiement par carte ou virement. Le statut se met à jour seul." },
            ].map((f, k) => (
              <Reveal key={f.t} delay={k * 0.08}>
                <div className="h-full rounded-[20px] border p-6" style={{ borderColor: line }}>
                  <span className="flex size-11 items-center justify-center rounded-[12px] bg-[#eff6ff] text-[#2563eb]">
                    <f.i className="size-5" />
                  </span>
                  <p className="mt-5 text-[18px] font-semibold tracking-[-0.02em]">{f.t}</p>
                  <p className="mt-2 text-[15px] leading-relaxed" style={{ color: muted }}>
                    {f.d}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>

      <section className="bg-[#0b1220] py-20 text-white sm:py-28">
        <Wrap className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <h2 className="text-[32px] font-bold leading-[1.08] tracking-[-0.035em] sm:text-[44px]">Trois étapes, et tu n&apos;y penses plus.</h2>
            <p className="mt-4 max-w-md text-[16px] leading-relaxed text-white/60">Le temps de prendre un café, tes relances sont en place.</p>
          </Reveal>
          <div className="flex flex-col gap-3">
            {[
              ["Importe tes factures", "Un fichier CSV ou ton outil de facturation : tout arrive en une fois."],
              ["Valide ta séquence", "Trois messages prêts à l'emploi, que tu peux réécrire à ta façon."],
              ["Encaisse", "Tu reçois une notification à chaque paiement. Le reste se fait seul."],
            ].map(([t, d], k) => (
              <Reveal key={t} delay={k * 0.1}>
                <div className="flex gap-5 rounded-[18px] border border-white/10 bg-white/[0.04] p-5">
                  <span className="font-mono text-[14px] font-semibold text-[#60a5fa]">0{k + 1}</span>
                  <div>
                    <p className="text-[17px] font-semibold">{t}</p>
                    <p className="mt-1 text-[15px] leading-relaxed text-white/60">{d}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>

      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal className="text-center">
            <h2 className="text-[32px] font-bold tracking-[-0.035em] sm:text-[44px]">Un seul prix. Tout compris.</h2>
            <p className="mt-3 text-[16px]" style={{ color: muted }}>
              Moins cher qu&apos;une seule facture oubliée.
            </p>
          </Reveal>
          <Reveal delay={0.1} className="mx-auto mt-10 max-w-md">
            <div className="rounded-[24px] border-2 border-[#2563eb] p-7 shadow-[0_40px_80px_-40px_rgba(37,99,235,0.5)]">
              <div className="flex items-center justify-between">
                <p className="text-[15px] font-semibold">Pro</p>
                <span className="rounded-full bg-[#eff6ff] px-3 py-1 text-[12px] font-semibold text-[#1d4ed8]">14 jours offerts</span>
              </div>
              <p className="mt-4 text-[54px] font-bold leading-none tracking-[-0.05em]">
                {price} €<span className="text-[17px] font-medium tracking-normal" style={{ color: muted }}> /mois HT</span>
              </p>
              <ul className="mt-6 flex flex-col gap-3 text-[15px]">
                {["Factures et clients illimités", "Relances e-mail et SMS", "Lien de paiement intégré", "Tableau de bord des encaissements", "Support par e-mail sous 24 h"].map((it) => (
                  <li key={it} className="flex items-center gap-3">
                    <Check className="size-4 shrink-0 text-[#2563eb]" strokeWidth={3} /> {it}
                  </li>
                ))}
              </ul>
              <span className="mt-7 block rounded-[12px] bg-[#2563eb] py-3.5 text-center text-[15px] font-semibold text-white">Commencer l&apos;essai</span>
              <p className="mt-3 text-center text-[12.5px]" style={{ color: muted }}>
                Sans engagement · résiliable en un clic
              </p>
            </div>
          </Reveal>
        </Wrap>
      </section>

      <section className="pb-20 sm:pb-28">
        <Wrap className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <Reveal>
            <h2 className="text-[30px] font-bold tracking-[-0.035em] sm:text-[38px]">Questions fréquentes</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <Faq
              line={line}
              text={ink}
              muted={muted}
              open="#2563eb"
              items={[
                { q: "Mes clients sauront que c'est automatique ?", a: "Non. Les messages partent de ton adresse e-mail, signés de ton nom, avec le ton que tu as choisi." },
                { q: "Je peux mettre une relance en pause ?", a: "Oui, facture par facture, en un clic. Utile quand un client t'a prévenu d'un retard." },
                { q: "Où va l'argent ?", a: "Directement sur ton compte bancaire. RelanceFacture ne touche jamais à tes paiements." },
                { q: "Il y a un engagement ?", a: "Aucun. L'abonnement se résilie à tout moment depuis ton espace." },
              ]}
            />
          </Reveal>
        </Wrap>
      </section>

      <section className="px-5 pb-16 sm:px-8">
        <Reveal className="mx-auto max-w-6xl overflow-hidden rounded-[28px] bg-[#2563eb] px-6 py-16 text-center text-white sm:py-20">
          <h2 className="mx-auto max-w-2xl text-[34px] font-bold leading-[1.05] tracking-[-0.04em] sm:text-[50px]">Arrête de courir après ton argent.</h2>
          <span className="mt-8 inline-flex items-center gap-2 rounded-[12px] bg-white px-6 py-3.5 text-[15px] font-semibold text-[#1d4ed8]">
            Essayer gratuitement <ArrowRight className="size-4" />
          </span>
        </Reveal>
      </section>
      <Footer name="RelanceFacture" url={url} logo={<LogoRelance />} line={line} muted={muted} tagline="Les relances de factures automatiques pour les indépendants et les petites entreprises." />
    </div>
  );
}

/* ───────────────────────── 2. AvisBoost ───────────────────────── */

function AvisDemo() {
  const step = useTick(3, 2200);
  const rating = ["4,2", "4,5", "4,8"][step];
  const count = [38, 61, 97][step];
  return (
    <div className="relative mx-auto w-full max-w-[340px]">
      <div className="rounded-[44px] border-[10px] border-[#14532d] bg-[#f7f7f2] p-4 shadow-[0_50px_90px_-40px_rgba(20,83,45,0.6)]">
        <p className="text-center text-[11px] font-medium text-[#64748b]">Messages · aujourd&apos;hui 18:42</p>
        <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} transition={{ delay: 0.3, duration: 0.6 }} className="mt-3 max-w-[90%] rounded-[18px] rounded-bl-[6px] bg-white px-4 py-3 text-[13.5px] leading-snug text-[#1f2937] shadow-sm">
          Merci pour ta visite au Fournil du Marché ! 🥐 Si tu as 30 secondes, ton avis nous aide énormément :
          <span className="mt-1 block font-semibold text-[#15803d]">avis.link/fournil</span>
        </motion.div>
        <div className="mt-5 rounded-[22px] bg-white p-4 shadow-sm">
          <p className="text-[12px] font-medium text-[#64748b]">Note Google</p>
          <div className="mt-1 flex items-end gap-2">
            <motion.span key={rating} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-[40px] font-extrabold leading-none tracking-[-0.04em] text-[#14532d]">
              {rating}
            </motion.span>
            <div className="mb-1.5 flex">
              {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} className="size-4 fill-[#facc15] text-[#facc15]" />
              ))}
            </div>
          </div>
          <p className="mt-1 text-[12px] text-[#64748b]">{count} avis · exemple de progression</p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#ecfccb]">
            <motion.div animate={{ width: `${[35, 62, 92][step]}%` }} transition={{ duration: 1, ease: EASE }} className="h-full rounded-full bg-[#65a30d]" />
          </div>
        </div>
      </div>
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -bottom-5 -right-2 hidden rounded-[16px] bg-[#a3e635] px-4 py-3 text-[13px] font-semibold text-[#14532d] shadow-xl sm:block md:-right-12"
      >
        Réponse écrite par l&apos;IA ✓
      </motion.div>
    </div>
  );
}

function AvisBoost({ price, url }: Props) {
  const green = "#14532d";
  const muted = "#4b5a4f";
  const line = "#dfe6d6";
  return (
    <div className={`${bricolage.className} bg-[#f6f5ee] text-[#14532d]`}>
      <Wrap className="flex items-center justify-between py-5">
        <LogoAvis />
        <nav className="hidden items-center gap-8 text-[15px] font-medium md:flex">
          <span>Comment ça marche</span>
          <span>Tarif</span>
          <span>FAQ</span>
        </nav>
        <span className="rounded-full bg-[#14532d] px-4 py-2 text-[14px] font-semibold text-[#f6f5ee]">Démarrer</span>
      </Wrap>

      <Wrap className="grid items-center gap-14 pb-20 pt-8 lg:grid-cols-[1.15fr_1fr] lg:pt-16">
        <div>
          <Reveal>
            <span className="inline-flex rounded-full bg-[#a3e635] px-3 py-1 text-[13px] font-semibold">Pour les commerces de quartier</span>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className="mt-5 text-[46px] font-extrabold leading-[0.95] tracking-[-0.05em] sm:text-[76px]">
              Plus d&apos;avis Google. <span className="block text-[#65a30d]">Zéro effort.</span>
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="mt-6 max-w-lg text-[18px] leading-relaxed" style={{ color: muted }}>
              Après chaque passage, ton client reçoit un SMS sympa avec le lien direct vers ta fiche. L&apos;IA répond à chaque avis pour toi. Ta note monte, toi tu bosses.
            </p>
          </Reveal>
          <Reveal delay={0.24} className="mt-8 flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-2 rounded-full bg-[#14532d] px-7 py-4 text-[16px] font-semibold text-[#f6f5ee]">
              Lancer mes avis <ArrowRight className="size-4" />
            </span>
            <span className="text-[14px]" style={{ color: muted }}>
              Installé en 5 minutes · sans engagement
            </span>
          </Reveal>
        </div>
        <Reveal delay={0.2}>
          <AvisDemo />
        </Reveal>
      </Wrap>

      <div className="overflow-hidden border-y py-5" style={{ borderColor: line }}>
        <motion.div animate={{ x: ["0%", "-50%"] }} transition={{ duration: 28, repeat: Infinity, ease: "linear" }} className="flex w-max gap-10 whitespace-nowrap text-[20px] font-semibold">
          {Array.from({ length: 2 }, (_, k) =>
            ["Boulangeries", "Coiffeurs", "Garages", "Restaurants", "Fleuristes", "Instituts", "Cavistes", "Opticiens"].map((m) => (
              <span key={`${k}-${m}`} className="flex items-center gap-10">
                {m} <Star className="size-4 fill-[#65a30d] text-[#65a30d]" />
              </span>
            ))
          )}
        </motion.div>
      </div>

      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal>
            <h2 className="max-w-2xl text-[36px] font-extrabold leading-[1] tracking-[-0.04em] sm:text-[54px]">Tes clients contents ne pensent pas à laisser un avis. On leur rappelle.</h2>
          </Reveal>
          <div className="mt-14 grid gap-4 md:grid-cols-2">
            {[
              { i: MessageSquare, t: "Un SMS après chaque visite", d: "Envoyé au bon moment, avec le lien direct vers ta fiche Google. Ton client n'a rien à chercher." },
              { i: Sparkles, t: "L'IA répond à ta place", d: "Une réponse polie et personnalisée à chaque avis. Tu peux la relire avant si tu veux." },
              { i: Bell, t: "Alerte avis négatif", d: "Prévenu tout de suite, pour régler le problème avec ton client avant qu'il ne s'installe." },
              { i: ShieldCheck, t: "Dans les règles de Google", d: "On demande un avis à tous tes clients, sans filtrer ni récompenser. Ta fiche ne risque rien." },
            ].map((f, k) => (
              <Reveal key={f.t} delay={(k % 2) * 0.08}>
                <div className="flex h-full gap-5 rounded-[28px] bg-white p-7">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#ecfccb] text-[#3f6212]">
                    <f.i className="size-5" />
                  </span>
                  <div>
                    <p className="text-[20px] font-bold tracking-[-0.02em]">{f.t}</p>
                    <p className="mt-2 text-[16px] leading-relaxed" style={{ color: muted }}>
                      {f.d}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>

      <section className="bg-[#14532d] py-20 text-[#f6f5ee] sm:py-28">
        <Wrap>
          <Reveal>
            <h2 className="text-[36px] font-extrabold tracking-[-0.04em] sm:text-[54px]">Prêt avant ce midi.</h2>
          </Reveal>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[
              ["Connecte ta fiche", "On récupère ta note et tes avis existants."],
              ["Ajoute tes clients", "Depuis ta caisse, un QR code au comptoir ou un simple numéro."],
              ["Regarde ta note", "Les SMS et les réponses partent tout seuls."],
            ].map(([t, d], k) => (
              <Reveal key={t} delay={k * 0.1}>
                <p className="text-[64px] font-extrabold leading-none text-[#a3e635]">{k + 1}</p>
                <p className="mt-3 text-[21px] font-bold">{t}</p>
                <p className="mt-1 text-[16px] text-[#f6f5ee]/70">{d}</p>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>

      <section className="py-20 sm:py-28">
        <Wrap className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <h2 className="text-[36px] font-extrabold leading-[1] tracking-[-0.04em] sm:text-[54px]">Un prix simple, par établissement.</h2>
            <p className="mt-4 max-w-md text-[17px]" style={{ color: muted }}>
              SMS inclus. Tu résilies quand tu veux, en un clic.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="rounded-[32px] bg-white p-8">
              <p className="text-[16px] font-semibold">Commerce</p>
              <p className="mt-3 text-[64px] font-extrabold leading-none tracking-[-0.05em]">
                {price} €<span className="text-[18px] font-medium tracking-normal" style={{ color: muted }}> /mois</span>
              </p>
              <ul className="mt-6 grid gap-3 text-[16px]">
                {["SMS d'avis illimités", "Réponses rédigées par l'IA", "Alertes avis négatifs", "QR code comptoir offert"].map((it) => (
                  <li key={it} className="flex items-center gap-3">
                    <span className="flex size-6 items-center justify-center rounded-full bg-[#a3e635]">
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                    {it}
                  </li>
                ))}
              </ul>
              <span className="mt-8 block rounded-full bg-[#14532d] py-4 text-center text-[16px] font-semibold text-[#f6f5ee]">Lancer mes avis</span>
            </div>
          </Reveal>
        </Wrap>
      </section>

      <section className="pb-20 sm:pb-28">
        <Wrap className="max-w-3xl">
          <Reveal>
            <h2 className="mb-6 text-[32px] font-extrabold tracking-[-0.04em] sm:text-[42px]">Questions</h2>
            <Faq
              line={line}
              text={green}
              muted={muted}
              open="#65a30d"
              items={[
                { q: "C'est autorisé par Google ?", a: "Oui. Demander un avis à tous ses clients est autorisé. Ce qui est interdit, c'est de trier les clients ou de les récompenser : on ne fait ni l'un ni l'autre." },
                { q: "Je dois installer quelque chose ?", a: "Non, tout se passe dans ton navigateur, sur ordinateur ou sur téléphone." },
                { q: "Et si j'ai plusieurs boutiques ?", a: "Chaque établissement a sa fiche, son tableau de bord et son abonnement." },
              ]}
            />
          </Reveal>
        </Wrap>
      </section>

      <section className="px-5 pb-16 sm:px-8">
        <Reveal className="mx-auto max-w-6xl rounded-[36px] bg-[#a3e635] px-6 py-16 text-center sm:py-20">
          <h2 className="mx-auto max-w-2xl text-[40px] font-extrabold leading-[0.98] tracking-[-0.05em] sm:text-[64px]">Ta meilleure pub, c&apos;est tes clients.</h2>
          <span className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#14532d] px-7 py-4 text-[16px] font-semibold text-[#f6f5ee]">
            Démarrer maintenant <ArrowRight className="size-4" />
          </span>
        </Reveal>
      </section>
      <Footer name="AvisBoost" url={url} logo={<LogoAvis />} line={line} muted={muted} tagline="Les avis Google en pilote automatique pour les commerces de proximité." />
    </div>
  );
}

/* ───────────────────────── 3. AgendaCoiff ───────────────────────── */

function AgendaDemo() {
  const pick = useTick(4, 1700);
  const slots = ["9:00", "10:30", "11:15", "14:00", "15:30", "17:45"];
  const taken = [1, 5];
  const chosen = [0, 3, 3, 3][pick];
  return (
    <div className="rounded-[28px] border border-[#ecd9d0] bg-white p-6 shadow-[0_40px_80px_-40px_rgba(159,18,57,0.35)]">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-full bg-[#fbe7ec] text-[15px] font-semibold text-[#9f1239]">LM</span>
        <div>
          <p className="text-[15px] font-semibold text-[#3b0d1c]">Salon Le Miroir</p>
          <p className="text-[13px] text-[#8a6b72]">Coupe + barbe · 45 min · 32 €</p>
        </div>
      </div>
      <div className="mt-5 flex gap-2 overflow-hidden">
        {["Mar 10", "Mer 11", "Jeu 12", "Ven 13"].map((d, i) => (
          <span key={d} className={`flex-1 rounded-[12px] py-2 text-center text-[13px] font-medium ${i === 2 ? "bg-[#3b0d1c] text-white" : "bg-[#faf3ef] text-[#6b4b52]"}`}>
            {d}
          </span>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {slots.map((s, i) => (
          <motion.span
            key={s}
            animate={chosen === i ? { scale: [1, 1.06, 1] } : {}}
            className="rounded-[12px] border py-3 text-center text-[14px] font-semibold"
            style={
              taken.includes(i)
                ? { borderColor: "#f0e4df", color: "#cbb6b0", textDecoration: "line-through" }
                : chosen === i
                  ? { background: "#9f1239", borderColor: "#9f1239", color: "#fff" }
                  : { borderColor: "#ecd9d0", color: "#3b0d1c" }
            }
          >
            {s}
          </motion.span>
        ))}
      </div>
      <AnimatePresence mode="wait">
        {pick >= 2 ? (
          <motion.div key="ok" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 flex items-center gap-3 rounded-[16px] bg-[#fbe7ec] px-4 py-3">
            <Check className="size-5 text-[#9f1239]" strokeWidth={3} />
            <span className="text-[14px] text-[#3b0d1c]">
              {pick === 2 ? "Réservé jeudi à 14:00 · acompte de 10 € payé" : "Rappel SMS programmé pour mercredi soir"}
            </span>
          </motion.div>
        ) : (
          <motion.div key="cta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 rounded-[16px] bg-[#3b0d1c] py-3 text-center text-[14px] font-semibold text-white">
            Réserver ce créneau
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AgendaCoiff({ price, url }: Props) {
  const wine = "#3b0d1c";
  const muted = "#7a5b61";
  const line = "#ead8d0";
  const serif = fraunces.className;
  return (
    <div className="bg-[#fbf6f1] text-[#3b0d1c]">
      <Wrap className="flex items-center justify-between py-6">
        <LogoAgenda />
        <nav className="hidden items-center gap-8 text-[14px] md:flex" style={{ color: muted }}>
          <span>Le salon en ligne</span>
          <span>Tarif</span>
          <span>Questions</span>
        </nav>
        <span className="rounded-full border border-[#3b0d1c] px-4 py-2 text-[13px] font-medium">Créer mon agenda</span>
      </Wrap>

      <Wrap className="grid items-center gap-14 pb-24 pt-10 lg:grid-cols-[1.2fr_1fr] lg:pt-20">
        <div>
          <Reveal>
            <p className="text-[13px] uppercase tracking-[0.22em]" style={{ color: muted }}>
              Coiffeurs · barbiers · instituts
            </p>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className={`${serif} mt-6 text-[50px] font-normal leading-[0.98] tracking-[-0.03em] sm:text-[84px]`}>
              Ton salon, <em className="text-[#9f1239]">réservé</em> même quand tu coupes.
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="mt-7 max-w-md text-[17px] leading-relaxed" style={{ color: muted }}>
              Tes clients prennent rendez-vous en ligne en 30 secondes, laissent un acompte et reçoivent un rappel la veille. Le téléphone arrête de sonner pendant les coupes.
            </p>
          </Reveal>
          <Reveal delay={0.24} className="mt-9 flex flex-wrap items-center gap-5">
            <span className="rounded-full bg-[#9f1239] px-7 py-4 text-[15px] font-medium text-white">Créer mon agenda gratuitement</span>
            <span className="text-[14px]" style={{ color: muted }}>
              14 jours offerts
            </span>
          </Reveal>
        </div>
        <Reveal delay={0.2}>
          <AgendaDemo />
        </Reveal>
      </Wrap>

      <section className="border-y py-20 sm:py-28" style={{ borderColor: line }}>
        <Wrap className="grid gap-12 lg:grid-cols-3">
          {[
            ["30 s", "pour réserver, sans créer de compte"],
            ["2 rappels", "par SMS, la veille et le matin même"],
            ["24 h/24", "ton agenda ouvert, même le dimanche"],
          ].map(([v, d], k) => (
            <Reveal key={v} delay={k * 0.1} className="text-center lg:text-left">
              <p className={`${serif} text-[64px] italic leading-none text-[#9f1239]`}>{v}</p>
              <p className="mt-3 text-[16px]" style={{ color: muted }}>
                {d}
              </p>
            </Reveal>
          ))}
        </Wrap>
      </section>

      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal className="mx-auto max-w-2xl text-center">
            <h2 className={`${serif} text-[40px] leading-[1.05] tracking-[-0.02em] sm:text-[58px]`}>
              Tout ce que fait une <em>bonne</em> réceptionniste.
            </h2>
          </Reveal>
          <div className="mt-16 grid gap-px overflow-hidden rounded-[28px] bg-[#ead8d0] md:grid-cols-2">
            {[
              ["Réservation en ligne", "Un lien à mettre sur Instagram, Google et ta vitrine. Tes clients choisissent prestation, coiffeur et créneau."],
              ["Rappels anti-lapin", "Un SMS la veille, un le matin. Les oublis deviennent rares."],
              ["Acompte à la réservation", "Tu choisis le montant, prestation par prestation. Un rendez-vous manqué ne te coûte plus rien."],
              ["Agenda d'équipe", "Chaque coiffeur a ses horaires, ses pauses et ses congés. Tout est synchronisé."],
            ].map(([t, d], k) => (
              <Reveal key={t} delay={(k % 2) * 0.08} className="bg-[#fbf6f1] p-8 sm:p-10">
                <p className={`${serif} text-[28px] leading-tight`}>{t}</p>
                <p className="mt-3 text-[16px] leading-relaxed" style={{ color: muted }}>
                  {d}
                </p>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>

      <section className="bg-[#3b0d1c] py-20 text-[#fbf6f1] sm:py-28">
        <Wrap className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <h2 className={`${serif} text-[42px] leading-[1.02] sm:text-[60px]`}>
              Un abonnement, <em className="text-[#f9a8bd]">tout le salon.</em>
            </h2>
            <p className="mt-5 max-w-md text-[16px] text-[#fbf6f1]/70">SMS de rappel inclus. Sans engagement, sans frais cachés.</p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="rounded-[28px] bg-[#fbf6f1] p-8 text-[#3b0d1c]">
              <p className="text-[13px] uppercase tracking-[0.2em]" style={{ color: muted }}>
                Salon
              </p>
              <p className={`${serif} mt-3 text-[68px] leading-none`}>
                {price} €<span className="font-sans text-[16px]" style={{ color: muted }}> / mois</span>
              </p>
              <ul className="mt-6 grid gap-3 text-[15.5px]">
                {["Rendez-vous illimités", "Rappels SMS inclus", "Acompte en ligne", "Jusqu'à 5 collaborateurs"].map((it) => (
                  <li key={it} className="flex items-center gap-3">
                    <Check className="size-4 text-[#9f1239]" strokeWidth={2.5} /> {it}
                  </li>
                ))}
              </ul>
              <span className="mt-8 block rounded-full bg-[#9f1239] py-4 text-center text-[15px] font-medium text-white">Essayer 14 jours</span>
            </div>
          </Reveal>
        </Wrap>
      </section>

      <section className="py-20 sm:py-28">
        <Wrap className="max-w-3xl">
          <Reveal>
            <h2 className={`${serif} mb-6 text-[40px] italic sm:text-[48px]`}>Questions</h2>
            <Faq
              line={line}
              text={wine}
              muted={muted}
              open="#9f1239"
              items={[
                { q: "Mes clients doivent créer un compte ?", a: "Non. Un prénom et un numéro de téléphone suffisent pour réserver." },
                { q: "Je peux bloquer des créneaux ?", a: "Oui : pauses, congés, jours fériés, en un geste depuis ton téléphone." },
                { q: "L'acompte est obligatoire ?", a: "C'est toi qui décides, prestation par prestation, et tu peux le désactiver à tout moment." },
              ]}
            />
          </Reveal>
        </Wrap>
      </section>

      <section className="pb-20 text-center">
        <Reveal>
          <h2 className={`${serif} mx-auto max-w-3xl px-5 text-[46px] leading-[1] sm:text-[76px]`}>
            Coiffe. <em className="text-[#9f1239]">On s&apos;occupe du reste.</em>
          </h2>
          <span className="mt-9 inline-block rounded-full bg-[#9f1239] px-8 py-4 text-[15px] font-medium text-white">Créer mon agenda</span>
        </Reveal>
      </section>
      <Footer name="Agenda Coiff" url={url} logo={<LogoAgenda />} line={line} muted={muted} tagline="La prise de rendez-vous en ligne pensée pour les salons de coiffure." />
    </div>
  );
}

/* ───────────────────────── 4. MenuFlash ───────────────────────── */

const MENU = [
  { lang: "FR", s: "Entrées", d: [["Burrata, tomates anciennes", "12"], ["Velouté de potimarron", "9"]], m: [["Risotto aux cèpes", "19"]] },
  { lang: "EN", s: "Starters", d: [["Burrata, heirloom tomatoes", "12"], ["Butternut squash soup", "9"]], m: [["Porcini mushroom risotto", "19"]] },
  { lang: "ES", s: "Entrantes", d: [["Burrata, tomates antiguos", "12"], ["Crema de calabaza", "9"]], m: [["Risotto de boletus", "19"]] },
  { lang: "DE", s: "Vorspeisen", d: [["Burrata, alte Tomatensorten", "12"], ["Kürbiscremesuppe", "9"]], m: [["Steinpilzrisotto", "19"]] },
];

function MenuDemo() {
  const i = useTick(MENU.length, 2000);
  const m = MENU[i];
  return (
    <div className="relative mx-auto w-full max-w-[320px]">
      <div className="absolute -inset-10 rounded-full bg-[#ff6a1a]/25 blur-3xl" />
      <div className="relative rounded-[42px] border border-white/10 bg-[#1c1916] p-3 shadow-2xl">
        <div className="rounded-[32px] bg-[#f5efe6] p-5 text-[#14110f]">
          <div className="flex items-center justify-between">
            <p className={`${spaceGrotesk.className} text-[15px] font-bold`}>Chez Léon</p>
            <div className="flex gap-1">
              {MENU.map((x, k) => (
                <span key={x.lang} className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${k === i ? "bg-[#ff6a1a] text-white" : "bg-black/5 text-black/50"}`}>
                  {x.lang}
                </span>
              ))}
            </div>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={m.lang} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }}>
              <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#ff6a1a]">{m.s}</p>
              {m.d.map(([n, p]) => (
                <div key={n} className="flex justify-between gap-3 border-b border-black/10 py-3 text-[14px]">
                  <span className="font-medium">{n}</span>
                  <span className="font-semibold">{p} €</span>
                </div>
              ))}
              <div className="mt-3 rounded-[14px] bg-[#14110f] p-3 text-white">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ff6a1a]">★ Suggestion du chef</p>
                <div className="mt-1 flex justify-between text-[14px] font-semibold">
                  <span>{m.m[0][0]}</span>
                  <span>{m.m[0][1]} €</span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
          <p className="mt-4 text-[11px] text-black/50">Allergènes : lait, gluten · détails sur chaque plat</p>
        </div>
      </div>
      <motion.div
        animate={{ rotate: [0, 4, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -left-4 bottom-10 hidden rounded-[18px] bg-white p-3 shadow-2xl sm:block md:-left-20"
      >
        <QrCode className="size-14 text-[#14110f]" strokeWidth={1.5} />
        <p className="mt-1 text-center text-[10px] font-bold text-[#14110f]">Table 7</p>
      </motion.div>
    </div>
  );
}

function MenuFlash({ price, url }: Props) {
  const muted = "#a59d93";
  const line = "rgba(255,255,255,0.1)";
  const sg = spaceGrotesk.className;
  return (
    <div className={`${sg} bg-[#14110f] text-white`}>
      <Wrap className="flex items-center justify-between py-5">
        <LogoMenu />
        <nav className="hidden items-center gap-8 text-[14px] md:flex" style={{ color: muted }}>
          <span>Le menu</span>
          <span>Tarif</span>
          <span>FAQ</span>
        </nav>
        <span className="rounded-[10px] bg-[#ff6a1a] px-4 py-2 text-[13px] font-bold text-[#14110f]">Créer mon menu</span>
      </Wrap>

      <Wrap className="grid items-center gap-16 pb-24 pt-10 lg:grid-cols-[1.2fr_1fr] lg:pt-16">
        <div>
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 text-[13px]" style={{ color: muted }}>
              <Globe className="size-3.5 text-[#ff6a1a]" /> Traduit en 12 langues
            </span>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className="mt-6 text-[48px] font-bold uppercase leading-[0.92] tracking-[-0.04em] sm:text-[86px]">
              Ta carte. <br />
              <span className="text-[#ff6a1a]">Dans leur</span> langue.
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="mt-7 max-w-md text-[17px] leading-relaxed" style={{ color: muted }}>
              Un QR code sur la table, et ta carte s&apos;ouvre sur le téléphone du client, belle et traduite automatiquement. Un plat épuisé ? Un clic et il disparaît.
            </p>
          </Reveal>
          <Reveal delay={0.24} className="mt-9 flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-2 rounded-[12px] bg-[#ff6a1a] px-6 py-4 text-[15px] font-bold text-[#14110f]">
              Créer mon menu <ArrowRight className="size-4" />
            </span>
            <span className="text-[14px]" style={{ color: muted }}>
              Prêt pour le service de ce soir
            </span>
          </Reveal>
        </div>
        <Reveal delay={0.2}>
          <MenuDemo />
        </Reveal>
      </Wrap>

      <section className="border-y py-6" style={{ borderColor: line }}>
        <div className="overflow-hidden">
          <motion.div animate={{ x: ["0%", "-50%"] }} transition={{ duration: 22, repeat: Infinity, ease: "linear" }} className="flex w-max gap-12 whitespace-nowrap text-[22px] font-bold uppercase" style={{ color: muted }}>
            {Array.from({ length: 2 }, (_, k) =>
              ["Français", "English", "Español", "Deutsch", "Italiano", "Português", "Nederlands", "中文", "日本語", "العربية", "Русский", "한국어"].map((l) => (
                <span key={`${k}-${l}`}>{l}</span>
              ))
            )}
          </motion.div>
        </div>
      </section>

      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal>
            <h2 className="max-w-3xl text-[36px] font-bold uppercase leading-[0.98] tracking-[-0.03em] sm:text-[56px]">Fini les cartes plastifiées et les traductions approximatives.</h2>
          </Reveal>
          <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              { i: Languages, t: "12 langues", d: "Chaque client lit la carte dans la langue de son téléphone." },
              { i: Zap, t: "Mise à jour en direct", d: "Prix, plat du jour, rupture : modifié depuis ton téléphone en plein service." },
              { i: Star, t: "Plats mis en avant", d: "Les suggestions du chef s'affichent en haut, là où l'œil se pose." },
              { i: ShieldCheck, t: "Allergènes clairs", d: "Affichés plat par plat, comme la réglementation le demande." },
            ].map((f, k) => (
              <Reveal key={f.t} delay={k * 0.07}>
                <div className="h-full rounded-[20px] border p-6" style={{ borderColor: line }}>
                  <f.i className="size-6 text-[#ff6a1a]" />
                  <p className="mt-6 text-[19px] font-bold">{f.t}</p>
                  <p className="mt-2 text-[15px] leading-relaxed" style={{ color: muted }}>
                    {f.d}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>

      <section className="bg-[#ff6a1a] py-20 text-[#14110f] sm:py-28">
        <Wrap>
          <Reveal>
            <h2 className="text-[40px] font-bold uppercase leading-[0.95] tracking-[-0.03em] sm:text-[64px]">Photo. QR. Service.</h2>
          </Reveal>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {[
              ["Envoie une photo de ta carte", "On la met en page et on la traduit pour toi."],
              ["Imprime ton QR code", "Sur les tables, en vitrine, sur l'addition."],
              ["Modifie quand tu veux", "Chaque changement est en ligne immédiatement."],
            ].map(([t, d], k) => (
              <Reveal key={t} delay={k * 0.1} className="border-t-2 border-[#14110f] pt-5">
                <p className="font-mono text-[14px] font-bold">0{k + 1}</p>
                <p className="mt-3 text-[22px] font-bold">{t}</p>
                <p className="mt-2 text-[16px] text-[#14110f]/75">{d}</p>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>

      <section className="py-20 sm:py-28">
        <Wrap className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <h2 className="text-[40px] font-bold uppercase leading-[0.95] tracking-[-0.03em] sm:text-[58px]">Moins cher qu&apos;une réimpression.</h2>
            <p className="mt-4 text-[17px]" style={{ color: muted }}>
              Un seul tarif par restaurant. Sans engagement.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="rounded-[24px] border border-[#ff6a1a] bg-[#1c1916] p-8">
              <p className="text-[14px] font-bold uppercase tracking-[0.18em] text-[#ff6a1a]">Restaurant</p>
              <p className="mt-3 text-[66px] font-bold leading-none tracking-[-0.04em]">
                {price} €<span className="text-[17px] font-medium tracking-normal" style={{ color: muted }}> /mois</span>
              </p>
              <ul className="mt-6 grid gap-3 text-[15.5px]">
                {["Menus et plats illimités", "Traduction en 12 langues", "QR codes à imprimer", "Modifications en direct"].map((it) => (
                  <li key={it} className="flex items-center gap-3">
                    <Check className="size-4 text-[#ff6a1a]" strokeWidth={3} /> {it}
                  </li>
                ))}
              </ul>
              <span className="mt-8 block rounded-[12px] bg-[#ff6a1a] py-4 text-center text-[15px] font-bold text-[#14110f]">Créer mon menu</span>
            </div>
          </Reveal>
        </Wrap>
      </section>

      <section className="pb-20 sm:pb-28">
        <Wrap className="max-w-3xl">
          <Reveal>
            <h2 className="mb-6 text-[34px] font-bold uppercase sm:text-[44px]">FAQ</h2>
            <Faq
              line={line}
              text="#ffffff"
              muted={muted}
              open="#ff6a1a"
              items={[
                { q: "Mes clients doivent télécharger une appli ?", a: "Non. Ils scannent le QR code avec l'appareil photo et la carte s'ouvre." },
                { q: "La traduction est fiable ?", a: "Elle est faite pour la cuisine, et tu peux corriger n'importe quel plat dans n'importe quelle langue." },
                { q: "Je garde ma carte papier ?", a: "Si tu veux : beaucoup de restaurants gardent les deux." },
              ]}
            />
          </Reveal>
        </Wrap>
      </section>

      <section className="px-5 pb-16 sm:px-8">
        <Reveal className="mx-auto max-w-6xl rounded-[28px] border border-white/10 bg-[radial-gradient(80%_120%_at_50%_100%,rgba(255,106,26,0.35),transparent)] px-6 py-16 text-center sm:py-24">
          <h2 className="mx-auto max-w-3xl text-[40px] font-bold uppercase leading-[0.95] tracking-[-0.03em] sm:text-[66px]">Une carte qui parle toutes les langues.</h2>
          <span className="mt-9 inline-flex items-center gap-2 rounded-[12px] bg-[#ff6a1a] px-7 py-4 text-[15px] font-bold text-[#14110f]">
            Créer mon menu <ArrowRight className="size-4" />
          </span>
        </Reveal>
      </section>
      <Footer name="MenuFlash" url={url} logo={<LogoMenu />} line={line} muted={muted} tagline="Le menu QR code traduit automatiquement pour les restaurants." />
    </div>
  );
}

/* ───────────────────────── 5. CoachPlan ───────────────────────── */

function CoachDemo() {
  const step = useTick(4, 1500);
  const ex = [
    ["Squat", "4 × 8", "60 kg"],
    ["Développé couché", "4 × 10", "45 kg"],
    ["Rowing haltère", "3 × 12", "18 kg"],
    ["Gainage", "3 × 45 s", "—"],
  ];
  return (
    <div className="rounded-[26px] border border-white/10 bg-[#15121f] p-5 shadow-[0_50px_100px_-40px_rgba(198,255,61,0.35)]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[12px] uppercase tracking-[0.16em] text-white/50">Séance du jour · Sarah</p>
          <p className={`${archivo.className} mt-1 text-[22px] font-black uppercase italic`}>Full body · S3</p>
        </div>
        <div className="relative size-14">
          <svg viewBox="0 0 36 36" className="size-14 -rotate-90">
            <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
            <motion.circle cx="18" cy="18" r="15" fill="none" stroke="#c6ff3d" strokeWidth="4" strokeLinecap="round" strokeDasharray="94.2" animate={{ strokeDashoffset: 94.2 - (94.2 * (step + 1)) / 4 }} transition={{ duration: 0.6 }} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[12px] font-bold">{(step + 1) * 25}%</span>
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-2">
        {ex.map(([n, s, w], i) => (
          <div key={n} className="flex items-center gap-3 rounded-[14px] bg-white/[0.04] px-4 py-3">
            <motion.span
              animate={i <= step ? { backgroundColor: "#c6ff3d", color: "#0c0a14" } : { backgroundColor: "rgba(255,255,255,0)", color: "rgba(255,255,255,0.4)" }}
              className="flex size-6 items-center justify-center rounded-full border border-white/20"
            >
              {i <= step && <Check className="size-3.5" strokeWidth={3} />}
            </motion.span>
            <span className="flex-1 text-[14px] font-semibold">{n}</span>
            <span className="text-[13px] text-white/60">{s}</span>
            <span className="w-12 text-right text-[13px] text-white/60">{w}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CoachPlan({ price, url }: Props) {
  const muted = "#a7a3b8";
  const line = "rgba(255,255,255,0.1)";
  const A = archivo.className;
  return (
    <div className={`${A} bg-[#0c0a14] text-white`}>
      <Wrap className="flex items-center justify-between py-5">
        <LogoCoach />
        <nav className="hidden items-center gap-8 text-[14px] font-medium md:flex" style={{ color: muted }}>
          <span>Pour les coachs</span>
          <span>Tarif</span>
          <span>FAQ</span>
        </nav>
        <span className="rounded-full bg-[#c6ff3d] px-4 py-2 text-[13px] font-bold text-[#0c0a14]">Essai gratuit</span>
      </Wrap>

      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-[#7c3aed]/30 blur-[120px]" />
        <Wrap className="relative grid items-center gap-14 pb-24 pt-10 lg:grid-cols-[1.15fr_1fr] lg:pt-16">
          <div>
            <Reveal>
              <span className="inline-flex rounded-full border border-[#c6ff3d]/40 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.14em] text-[#c6ff3d]">Pour les coachs sportifs</span>
            </Reveal>
            <Reveal delay={0.08}>
              <h1 className="mt-6 text-[52px] font-black uppercase italic leading-[0.88] tracking-[-0.03em] sm:text-[92px]">
                Coache <span className="text-[#c6ff3d]">plus</span>. Écris moins.
              </h1>
            </Reveal>
            <Reveal delay={0.16}>
              <p className="mt-7 max-w-md text-[17px] leading-relaxed" style={{ color: muted }}>
                Les programmes de tes clients créés en quelques minutes avec l&apos;IA, chaque séance suivie, ton abonnement encaissé tout seul. Tout au même endroit.
              </p>
            </Reveal>
            <Reveal delay={0.24} className="mt-9 flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-2 rounded-full bg-[#c6ff3d] px-7 py-4 text-[15px] font-bold uppercase text-[#0c0a14]">
                Commencer gratuitement <ArrowRight className="size-4" />
              </span>
              <span className="text-[14px]" style={{ color: muted }}>
                Tes 3 premiers clients offerts
              </span>
            </Reveal>
          </div>
          <Reveal delay={0.2}>
            <CoachDemo />
          </Reveal>
        </Wrap>
      </div>

      <section className="py-20 sm:py-28">
        <Wrap>
          <div className="grid gap-4 md:grid-cols-6">
            {[
              { t: "Programmes générés par l'IA", d: "Objectif, niveau, matériel : l'IA propose une semaine complète, tu ajustes en deux clics.", c: "md:col-span-4", hi: true },
              { t: "Suivi en direct", d: "Ton client coche ses séances, note ses charges et son ressenti.", c: "md:col-span-2" },
              { t: "Paiement intégré", d: "L'abonnement de tes clients prélevé chaque mois, versé sur ton compte.", c: "md:col-span-2" },
              { t: "Une appli pour tes clients", d: "Un simple lien, sans rien installer. Ton nom, ton logo, tes programmes.", c: "md:col-span-2" },
              { t: "Messagerie", d: "Fini les vocaux perdus sur WhatsApp.", c: "md:col-span-2" },
            ].map((f, k) => (
              <Reveal key={f.t} delay={k * 0.06} className={f.c}>
                <div className={`h-full rounded-[24px] p-7 ${f.hi ? "bg-[#c6ff3d] text-[#0c0a14]" : "border border-white/10 bg-white/[0.03]"}`}>
                  <p className={`font-black uppercase italic leading-[0.95] ${f.hi ? "text-[34px] sm:text-[44px]" : "text-[22px]"}`}>{f.t}</p>
                  <p className={`mt-3 max-w-md text-[15.5px] leading-relaxed ${f.hi ? "text-[#0c0a14]/75" : ""}`} style={f.hi ? undefined : { color: muted }}>
                    {f.d}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>

      <section className="border-y py-20 sm:py-28" style={{ borderColor: line }}>
        <Wrap>
          <Reveal>
            <h2 className="text-[42px] font-black uppercase italic leading-[0.9] sm:text-[68px]">
              Nouveau client. <span className="text-[#c6ff3d]">Programme envoyé.</span>
            </h2>
          </Reveal>
          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {[
              ["01", "Ajoute ton client", "Objectif, niveau, blessures, matériel. Une minute."],
              ["02", "Génère son programme", "L'IA propose, tu valides ou tu modifies."],
              ["03", "Suis ses progrès", "Séances, charges, ressenti : tout remonte dans ton tableau."],
            ].map(([n, t, d], k) => (
              <Reveal key={n} delay={k * 0.1}>
                <p className="text-[56px] font-black italic leading-none text-white/15">{n}</p>
                <p className="mt-2 text-[22px] font-extrabold uppercase">{t}</p>
                <p className="mt-2 text-[16px]" style={{ color: muted }}>
                  {d}
                </p>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>

      <section className="py-20 sm:py-28">
        <Wrap className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <h2 className="text-[42px] font-black uppercase italic leading-[0.9] sm:text-[64px]">Un tarif. Clients illimités.</h2>
            <p className="mt-5 max-w-md text-[17px]" style={{ color: muted }}>
              Rentabilisé dès ton premier client. Sans engagement.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="rounded-[28px] border border-[#c6ff3d]/50 bg-[#15121f] p-8">
              <p className="text-[14px] font-bold uppercase tracking-[0.16em] text-[#c6ff3d]">Coach</p>
              <p className="mt-3 text-[70px] font-black italic leading-none">
                {price} €<span className="text-[17px] font-medium not-italic" style={{ color: muted }}> /mois</span>
              </p>
              <ul className="mt-6 grid gap-3 text-[15.5px]">
                {["Clients illimités", "Programmes générés par l'IA", "Encaissement des abonnements", "Appli client à ton nom"].map((it) => (
                  <li key={it} className="flex items-center gap-3">
                    <Check className="size-4 text-[#c6ff3d]" strokeWidth={3} /> {it}
                  </li>
                ))}
              </ul>
              <span className="mt-8 block rounded-full bg-[#c6ff3d] py-4 text-center text-[15px] font-bold uppercase text-[#0c0a14]">Commencer</span>
            </div>
          </Reveal>
        </Wrap>
      </section>

      <section className="pb-20 sm:pb-28">
        <Wrap className="max-w-3xl">
          <Reveal>
            <h2 className="mb-6 text-[38px] font-black uppercase italic sm:text-[48px]">FAQ</h2>
            <Faq
              line={line}
              text="#ffffff"
              muted={muted}
              open="#c6ff3d"
              items={[
                { q: "Mes clients doivent installer une appli ?", a: "Non : ils reçoivent un lien et retrouvent leurs séances directement sur leur téléphone." },
                { q: "Je garde la main sur les programmes ?", a: "Toujours. L'IA fait une proposition, c'est toi qui valides chaque séance." },
                { q: "Comment je suis payé ?", a: "Les abonnements de tes clients sont prélevés chaque mois et versés sur ton compte bancaire." },
              ]}
            />
          </Reveal>
        </Wrap>
      </section>

      <section className="px-5 pb-16 sm:px-8">
        <Reveal className="mx-auto max-w-6xl rounded-[32px] bg-[#c6ff3d] px-6 py-16 text-center text-[#0c0a14] sm:py-24">
          <h2 className="mx-auto max-w-3xl text-[42px] font-black uppercase italic leading-[0.9] sm:text-[72px]">Plus de clients. Pas plus de soirées.</h2>
          <span className="mt-9 inline-flex items-center gap-2 rounded-full bg-[#0c0a14] px-7 py-4 text-[15px] font-bold uppercase text-[#c6ff3d]">
            Essai gratuit <ArrowRight className="size-4" />
          </span>
        </Reveal>
      </section>
      <Footer name="CoachPlan" url={url} logo={<LogoCoach />} line={line} muted={muted} tagline="Le logiciel des coachs sportifs : programmes, suivi et paiements." />
    </div>
  );
}

/* ───────────────────────── 6. AnnonceImmo ───────────────────────── */

const ANNONCE =
  "Au 4e étage avec ascenseur, ce trois-pièces traversant offre un séjour baigné de lumière ouvert sur un balcon plein sud. Deux chambres au calme sur cour, une cuisine équipée et une cave complètent ce bien rare, à deux pas du parc.";

function ImmoDemo() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((v) => (v >= ANNONCE.length + 40 ? 0 : v + 3)), 45);
    return () => clearInterval(t);
  }, []);
  const done = n >= ANNONCE.length;
  return (
    <div className="overflow-hidden rounded-[24px] border border-[#e4ddd0] bg-white shadow-[0_50px_100px_-50px_rgba(15,61,62,0.55)]">
      <div className="grid grid-cols-3 gap-1 p-1">
        <div className="col-span-2 row-span-2 h-40 rounded-l-[20px] bg-[linear-gradient(135deg,#d9e7e3,#7fa9a2_55%,#0f3d3e)] sm:h-48" />
        <div className="h-[78px] rounded-tr-[20px] bg-[linear-gradient(135deg,#efe4d2,#c9a978)] sm:h-[94px]" />
        <div className="h-[78px] rounded-br-[4px] bg-[linear-gradient(135deg,#e4ebe6,#9db8ad)] sm:h-[94px]" />
      </div>
      <div className="p-5">
        <div className="flex flex-wrap gap-2 text-[12px] font-medium text-[#0f3d3e]">
          {["T3 · 68 m²", "Balcon sud", "4e avec ascenseur", "DPE C"].map((t) => (
            <span key={t} className="rounded-full bg-[#eef3f1] px-2.5 py-1">
              {t}
            </span>
          ))}
        </div>
        <p className={`${newsreader.className} mt-4 text-[22px] font-medium leading-snug text-[#0f3d3e]`}>Lumineux T3 avec balcon plein sud, à deux pas du parc</p>
        <p className="mt-2 min-h-[110px] text-[14px] leading-relaxed text-[#4a5856]">
          {ANNONCE.slice(0, n)}
          {!done && <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-[#0f3d3e]" />}
        </p>
        <div className="mt-3 flex items-center justify-between border-t border-[#efe9df] pt-3 text-[12px] text-[#7b8785]">
          <span className="flex items-center gap-1.5">
            <Sparkles className="size-3.5 text-[#b08a4f]" /> {done ? "Écrite en 9 secondes" : "Rédaction en cours…"}
          </span>
          <span className="flex gap-1.5 font-semibold text-[#0f3d3e]">
            <span className="rounded bg-[#0f3d3e] px-1.5 text-white">FR</span>
            <span className="rounded bg-[#eef3f1] px-1.5">EN</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function AnnonceImmo({ price, url }: Props) {
  const teal = "#0f3d3e";
  const muted = "#5d6b69";
  const line = "#e4ddd0";
  const N = newsreader.className;
  return (
    <div className={`${interTight.className} bg-[#f7f3ec] text-[#0f3d3e]`}>
      <Wrap className="flex items-center justify-between py-5">
        <LogoImmo />
        <nav className="hidden items-center gap-8 text-[14px] md:flex" style={{ color: muted }}>
          <span>Exemples</span>
          <span>Tarif</span>
          <span>FAQ</span>
        </nav>
        <span className="rounded-[10px] bg-[#0f3d3e] px-4 py-2 text-[13px] font-semibold text-[#f7f3ec]">Essayer</span>
      </Wrap>

      <Wrap className="grid items-center gap-14 pb-24 pt-10 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
        <div>
          <Reveal>
            <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-[#b08a4f]">Pour les agents immobiliers</p>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className={`${N} mt-5 text-[48px] font-medium leading-[1] tracking-[-0.03em] sm:text-[78px]`}>
              L&apos;annonce qui fait visiter, <em>écrite en 10 secondes.</em>
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="mt-7 max-w-md text-[17px] leading-relaxed" style={{ color: muted }}>
              Dépose tes photos et trois infos sur le bien. AnnonceImmo rédige une annonce claire, précise et vendeuse, en français et en anglais, prête à publier sur tes portails.
            </p>
          </Reveal>
          <Reveal delay={0.24} className="mt-9 flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-2 rounded-[12px] bg-[#0f3d3e] px-6 py-4 text-[15px] font-semibold text-[#f7f3ec]">
              Écrire ma première annonce <ArrowRight className="size-4" />
            </span>
            <span className="text-[14px]" style={{ color: muted }}>
              5 annonces offertes
            </span>
          </Reveal>
        </div>
        <Reveal delay={0.2}>
          <ImmoDemo />
        </Reveal>
      </Wrap>

      <section className="bg-white py-20 sm:py-28">
        <Wrap className="grid gap-14 lg:grid-cols-2">
          <Reveal>
            <h2 className={`${N} text-[40px] font-medium leading-[1.05] tracking-[-0.02em] sm:text-[56px]`}>
              Arrête de réécrire <em>« lumineux et fonctionnel »</em> pour la centième fois.
            </h2>
          </Reveal>
          <div className="flex flex-col">
            {[
              ["Écrite d'après tes photos", "L'IA repère les vrais atouts du bien : exposition, volumes, vue, rangements."],
              ["Version anglaise incluse", "Pour les acheteurs étrangers et les expatriés, sans passer par un traducteur."],
              ["Le ton de ton agence", "Sobre, chaleureux ou haut de gamme : tu choisis une fois, il est gardé."],
              ["Mentions à ta place", "DPE, honoraires et surface bien placés. Tu relis, tu publies."],
            ].map(([t, d], k) => (
              <Reveal key={t} delay={k * 0.07}>
                <div className="flex gap-5 border-b py-6" style={{ borderColor: line }}>
                  <span className={`${N} text-[22px] italic text-[#b08a4f]`}>{k + 1}.</span>
                  <div>
                    <p className="text-[18px] font-semibold">{t}</p>
                    <p className="mt-1 text-[15.5px] leading-relaxed" style={{ color: muted }}>
                      {d}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </Wrap>
      </section>

      <section className="py-20 sm:py-28">
        <Wrap>
          <Reveal className="text-center">
            <h2 className={`${N} text-[40px] font-medium tracking-[-0.02em] sm:text-[56px]`}>
              Du mandat à l&apos;annonce, <em>en trois gestes.</em>
            </h2>
          </Reveal>
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {[
              [Lock, "Dépose tes photos", "Elles restent privées, dans ton espace."],
              [Sparkles, "L'IA rédige", "Titre, description et points forts en 10 secondes."],
              [Send, "Publie partout", "Copie en un clic vers tes portails habituels."],
            ].map(([Icon, t, d], k) => {
              const I = Icon as typeof Lock;
              return (
                <Reveal key={t as string} delay={k * 0.1}>
                  <div className="h-full rounded-[22px] border bg-white p-7" style={{ borderColor: line }}>
                    <span className="flex size-12 items-center justify-center rounded-full bg-[#0f3d3e] text-[#f4d6a4]">
                      <I className="size-5" />
                    </span>
                    <p className="mt-5 text-[19px] font-semibold">{t as string}</p>
                    <p className="mt-2 text-[15.5px]" style={{ color: muted }}>
                      {d as string}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </Wrap>
      </section>

      <section className="bg-[#0f3d3e] py-20 text-[#f7f3ec] sm:py-28">
        <Wrap className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <h2 className={`${N} text-[44px] font-medium leading-[1] sm:text-[62px]`}>
              Le prix d&apos;un café <em className="text-[#f4d6a4]">par annonce.</em>
            </h2>
            <p className="mt-5 max-w-md text-[16.5px] text-[#f7f3ec]/70">Annonces illimitées pour toute l&apos;agence. Sans engagement.</p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="rounded-[26px] bg-[#f7f3ec] p-8 text-[#0f3d3e]">
              <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-[#b08a4f]">Agence</p>
              <p className={`${N} mt-3 text-[70px] font-medium leading-none`}>
                {price} €<span className={`${interTight.className} text-[16px]`} style={{ color: muted }}>
                  {" "}
                  /mois
                </span>
              </p>
              <ul className="mt-6 grid gap-3 text-[15.5px]">
                {["Annonces illimitées", "Français et anglais", "Ton de ton agence", "3 agents inclus"].map((it) => (
                  <li key={it} className="flex items-center gap-3">
                    <Check className="size-4 text-[#b08a4f]" strokeWidth={3} /> {it}
                  </li>
                ))}
              </ul>
              <span className="mt-8 block rounded-[12px] bg-[#0f3d3e] py-4 text-center text-[15px] font-semibold text-[#f7f3ec]">Écrire ma première annonce</span>
            </div>
          </Reveal>
        </Wrap>
      </section>

      <section className="py-20 sm:py-28">
        <Wrap className="max-w-3xl">
          <Reveal>
            <h2 className={`${N} mb-6 text-[40px] font-medium sm:text-[50px]`}>Questions</h2>
            <Faq
              line={line}
              text={teal}
              muted={muted}
              open="#b08a4f"
              items={[
                { q: "Je peux modifier l'annonce ?", a: "Chaque phrase est modifiable, et tu peux demander une autre version en un clic." },
                { q: "Ça marche pour la location ?", a: "Oui, vente comme location, appartement comme maison ou local." },
                { q: "Mes photos sont partagées ?", a: "Jamais. Elles restent dans ton espace et ne servent qu'à rédiger tes annonces." },
              ]}
            />
          </Reveal>
        </Wrap>
      </section>

      <section className="pb-20 text-center">
        <Reveal>
          <h2 className={`${N} mx-auto max-w-3xl px-5 text-[46px] font-medium leading-[1] sm:text-[74px]`}>
            Plus de visites. <em>Moins d&apos;écriture.</em>
          </h2>
          <span className="mt-9 inline-flex items-center gap-2 rounded-[12px] bg-[#0f3d3e] px-7 py-4 text-[15px] font-semibold text-[#f7f3ec]">
            Essayer gratuitement <ArrowRight className="size-4" />
          </span>
        </Reveal>
      </section>
      <Footer name="AnnonceImmo" url={url} logo={<LogoImmo />} line={line} muted={muted} tagline="Les annonces immobilières rédigées par l'IA pour les agences et les mandataires." />
    </div>
  );
}

/* ───────────────────────── export ───────────────────────── */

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
    <div className="overflow-x-clip">
      <Page price={price} url={url} />
    </div>
  );
}
