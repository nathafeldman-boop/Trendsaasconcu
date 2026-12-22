"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { StepShell } from "@/components/onboarding/step-shell";
import { Button } from "@/components/ui/button";
import type { Answers } from "@/components/onboarding/funnel";
import type { ShellProps } from "@/components/onboarding/funnel-screens";
import { readFoundIdea } from "@/lib/onboarding/found-idea";
import { useFirstName } from "@/components/onboarding/trust-screens";
import { COACH, CoachAvatar } from "@/components/onboarding/coach";

// Right after the fingerprint: a short chat with Max ("I take care of
// everything"), then the plan being built live, with two quick yes/no
// questions on the way to keep them engaged.

type Line = { from: "coach" | "me"; text: string };

const CHAT: Line[] = [
  { from: "coach", text: "Je te trouve ton idée, j'écris le prompt qui construit ton site et je te montre où sont tes clients." },
  { from: "coach", text: "Puis je te prépare ta feuille de route jusqu'à tes premiers revenus, étape par étape." },
  { from: "me", text: "Et moi, je fais quoi ?" },
  { from: "coach", text: "Toi, tu suis le plan, une étape à la fois. Je suis là à chaque étape." },
];

function Typing() {
  return (
    <span className="flex items-center gap-1 px-1 py-1">
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="size-2 rounded-full bg-ink-muted" animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
      ))}
    </span>
  );
}

export function CoachChatScreen({ shell, onNext }: { shell: ShellProps; onNext: () => void }) {
  const name = useFirstName();
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(true);

  useEffect(() => {
    if (shown >= CHAT.length) return;
    const line = CHAT[shown];
    const typeFor = line.from === "coach" ? 1100 + line.text.length * 12 : 700;
    const a = window.setTimeout(() => setTyping(line.from === "coach"), 0);
    const b = window.setTimeout(() => {
      setShown((n) => n + 1);
      setTyping(false);
    }, typeFor);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [shown]);

  const done = shown >= CHAT.length;

  return (
    <StepShell
      {...shell}
      eyebrow="Ton coach"
      title={name ? `Je m'occupe de tout, ${name}.` : "Je m'occupe de tout."}
      footer={
        <Button className="w-full" disabled={!done} onClick={onNext}>
          Construire mon SaaS
        </Button>
      }
    >
      <p className="mb-2 pl-14 font-body text-[13px] text-ink-faint">{COACH.name}, ton coach</p>
      <div className="flex flex-col gap-2.5">
        {CHAT.slice(0, shown).map((line, i) => {
          const lastOfRun = line.from === "coach" && CHAT[i + 1]?.from !== "coach";
          return line.from === "coach" ? (
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-end gap-3">
              <span className="w-11 shrink-0">{lastOfRun && <CoachAvatar size={44} />}</span>
              <p className="max-w-[85%] rounded-[20px] border border-ink/10 bg-ink/[0.05] px-4 py-3 font-body text-[15.5px] leading-snug text-ink">{line.text}</p>
            </motion.div>
          ) : (
            <motion.p
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="ml-auto max-w-[80%] rounded-[20px] bg-accent px-4 py-3 font-body text-[15.5px] font-semibold text-canvas"
            >
              {line.text}
            </motion.p>
          );
        })}
        {typing && !done && (
          <div className="flex items-end gap-3">
            <CoachAvatar size={44} />
            <span className="rounded-[20px] border border-ink/10 bg-ink/[0.05] px-3 py-2">
              <Typing />
            </span>
          </div>
        )}
      </div>
    </StepShell>
  );
}

// ───────────────────────── The plan being built

type Task = { label: string; code: { k: string; v: string }[] };

function tasks(answers: Answers): Task[] {
  const idea = readFoundIdea(answers);
  const goal = Number(answers.revenueGoal) || 3000;
  const dream = String(answers.dream ?? "liberte");
  return [
    { label: "J'ai lu tes réponses", code: [{ k: "objectif", v: `${goal.toLocaleString("fr-FR")} € / mois` }, { k: "reve", v: `"${dream}"` }] },
    { label: "J'ai choisi ton idée", code: [{ k: "idee", v: `"${idea?.title ?? "ton SaaS"}"` }, { k: "prix", v: `${idea?.price_per_month ?? 19} € / mois` }] },
    { label: "J'écris le prompt de ton site", code: [{ k: "pages", v: "accueil, inscription, paiement" }, { k: "outil", v: '"Claude Code"' }] },
    { label: "Je trouve où sont tes clients", code: [{ k: "canal", v: '"TikTok + Reels"' }, { k: "videos", v: "3 scripts prêts" }] },
    { label: "Je prépare ta feuille de route", code: [{ k: "etapes", v: "jour 1 → jour 30" }, { k: "premier_client", v: "objectif semaine 1" }] },
  ];
}

const QUESTIONS = [
  { at: 2, title: "Es-tu prêt à investir sur toi-même ?", sub: "Ton premier SaaS, c'est la meilleure chose que tu peux faire pour ton avenir." },
  { at: 4, title: "Tu t'engages à suivre ton plan chaque jour ?", sub: "20 minutes par jour suffisent : c'est la régularité qui fait les premiers clients." },
];

export function PlanBuildScreen({ shell, answers, onNext }: { shell: ShellProps; answers: Answers; onNext: () => void }) {
  const name = useFirstName();
  const list = tasks(answers);
  const [done, setDone] = useState(0);
  const [asking, setAsking] = useState<number | null>(null);
  const [asked, setAsked] = useState<number[]>([]);

  useEffect(() => {
    if (asking !== null || done >= list.length) return;
    const q = QUESTIONS.findIndex((x, i) => x.at === done && !asked.includes(i));
    const id = window.setTimeout(() => (q >= 0 ? setAsking(q) : setDone((d) => d + 1)), q >= 0 ? 500 : 1500);
    return () => window.clearTimeout(id);
  }, [done, asking, asked, list.length]);

  const pct = Math.round((done / list.length) * 100);
  const finished = done >= list.length;

  function answer() {
    if (asking === null) return;
    setAsked((a) => [...a, asking]);
    setAsking(null);
  }

  return (
    <StepShell
      {...shell}
      eyebrow={`${pct} %`}
      title={name ? `On construit ton plan, ${name}.` : "On construit ton plan."}
      footer={
        finished ? null : (
          <div>
            <div className="h-1.5 overflow-hidden rounded-full bg-ink/10">
              <motion.div className="h-full rounded-full bg-accent" animate={{ width: `${Math.max(6, pct)}%` }} transition={{ duration: 0.6 }} />
            </div>
            <p className="mt-3 flex items-center gap-2 font-body text-[14px] text-ink-muted">
              <Loader2 className="size-4 animate-spin text-accent" /> {list[Math.min(done, list.length - 1)].label}…
            </p>
          </div>
        )
      }
    >
      <div className="rounded-[24px] border border-ink/10 bg-ink/[0.03] p-4">
        {list.map((t, i) =>
          i < done ? (
            <motion.div key={t.label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mb-4">
              <p className="font-body text-[12.5px] text-ink-faint">◆ Réflexion</p>
              <p className="mt-1 flex items-center justify-between gap-2 font-body text-[15px] font-semibold text-ink">
                <span className="flex items-center gap-2">
                  <Check className="size-4 text-success" /> {t.label}
                </span>
                <span className="font-mono text-[12px] text-success">+{t.code.length}</span>
              </p>
              <pre className="mt-2 overflow-hidden rounded-[14px] border border-success/20 bg-black/30 p-3 font-mono text-[12.5px] leading-relaxed">
                {t.code.map((c) => (
                  <div key={c.k} className="truncate">
                    <span className="text-success">+ </span>
                    <span className="text-accent-light">{c.k}</span>
                    <span className="text-ink-faint">: </span>
                    <span className="text-amber-300">{c.v}</span>
                  </div>
                ))}
              </pre>
            </motion.div>
          ) : i === done && !finished ? (
            <p key={t.label} className="font-body text-[14px] text-ink-muted">
              ◆ {t.label}…
            </p>
          ) : null
        )}
      </div>

      {/* Done: the plan-ready sheet slides up from the bottom. */}
      <AnimatePresence>
        {finished && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 backdrop-blur-sm">
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 30, delay: 0.3 }}
              className="w-full max-w-[560px] rounded-t-[32px] border border-ink/10 bg-canvas-raised px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-3 text-center"
            >
              <span className="mx-auto block h-1 w-10 rounded-full bg-ink/20" />
              <span className="mx-auto mt-5 flex size-16 items-center justify-center rounded-full border border-success/40 bg-success/10 text-success shadow-[0_0_30px_rgba(52,211,153,0.25)]">
                <Check className="size-7" />
              </span>
              <h2 className="mt-4 font-display text-[28px] font-semibold leading-tight text-ink">Ton plan personnalisé est prêt.</h2>
              <p className="mt-2 font-body text-[15px] text-ink-muted">Maintenant, il est temps de passer à l&apos;action{name ? `, ${name}` : ""}.</p>
              <ol className="mt-5 divide-y divide-ink/10 rounded-[22px] border border-ink/10 text-left">
                {[
                  { t: "Ton idée", d: "Choisie pour ton profil et ton temps", ok: true },
                  { t: "Ton site", d: "Le prompt qui le construit, sans coder" },
                  { t: "Tes premiers clients", d: "Les canaux qui marchent pour ton projet" },
                  { t: `${(Number(answers.revenueGoal) || 3000).toLocaleString("fr-FR")} € par mois`, d: "Ton objectif, étape par étape, à ton rythme" },
                ].map((row, i) => (
                  <li key={row.t} className="flex items-center gap-3 px-4 py-3.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-ink/70 font-display text-[14px] font-semibold text-ink">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-body text-[15.5px] font-semibold text-ink">{row.t}</span>
                      <span className="block font-body text-[13px] text-ink-muted">{row.d}</span>
                    </span>
                    {row.ok && <Check className="size-4 text-success" />}
                  </li>
                ))}
              </ol>
              <Button className="mt-5 w-full" onClick={onNext}>
                Voir mon plan
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {asking !== null && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 px-5 backdrop-blur-md">
            <motion.div initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} className="w-full max-w-[420px] rounded-[24px] border border-ink/12 bg-canvas-raised p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">Question rapide</p>
              <h2 className="mt-3 font-display text-[26px] font-semibold leading-tight text-ink">{QUESTIONS[asking].title}</h2>
              <p className="mt-2 font-body text-[15px] leading-relaxed text-ink-muted">{QUESTIONS[asking].sub}</p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button type="button" onClick={answer} className="h-12 rounded-[14px] border border-ink/15 bg-ink/[0.04] font-body text-[16px] font-semibold text-ink">
                  Non
                </button>
                <button type="button" onClick={answer} className="h-12 rounded-[14px] bg-ink font-body text-[16px] font-semibold text-canvas">
                  Oui
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </StepShell>
  );
}
