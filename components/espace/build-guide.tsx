"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Check, ChevronDown, Copy, KeyRound, Loader2, LockKeyhole, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyButton, OPEN_STEP_EVENT, Steps } from "@/components/espace/kit";
import { CHECKLIST_HELP, CODE_TOOLS } from "@/lib/espace/content";
import {
  DATA,
  GUIDE_STEPS,
  guideKey,
  isAllInOne,
  BEST_HOST,
  HOSTING,
  LOGINS,
  PAYWALLS,
  PHASES,
  QUESTION_COUNTS,
  resolveChoices,
  stepKeys,
  stepLinks,
  stepPrompt,
  STYLES,
  TOOL_CHAT,
  TRIAL_DAYS,
  type GuideChoices,
  type GuideOption,
  type StepId,
  type StoredChoices,
} from "@/lib/espace/guide";
import type { GuidePlan } from "@/lib/espace/guide-plan";
import { TOUR_EVENTS } from "@/lib/espace/tour";
import { track } from "@/lib/analytics/track";
import { cn } from "@/lib/utils";
import { AskCoach, GoTo } from "@/components/espace/shortcuts";

// The step-by-step guide: one step open at a time, a question when there is
// something to decide (with what we'd pick for this SaaS), then the prompt.

export type SavedPlan = { key: string; plan: GuidePlan };

export function BuildGuide({
  idea,
  tool,
  checklist,
  online,
  onOnline,
  onTool,
  toggle,
  initialPlan,
  initialChoices,
  saveChoices,
}: {
  idea: string;
  tool: string | null;
  checklist: Record<string, boolean>;
  /** Their saved site opens. */
  online: boolean;
  onOnline: () => void;
  onTool: (tool: string) => void;
  toggle: (id: string) => void;
  initialPlan: SavedPlan | null;
  initialChoices: StoredChoices | null;
  saveChoices: (choices: StoredChoices) => void;
}) {
  const key = guideKey(idea);
  const [saved, setSaved] = useState(initialPlan);
  const [stored, setStored] = useState(initialChoices);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const plan = saved?.key === key ? saved.plan : null;
  const choices = useMemo(() => (plan ? resolveChoices(plan, stored, key) : null), [plan, stored, key]);

  const next = GUIDE_STEPS.find((s) => !checklist[s.id])?.id ?? null;
  const [open, setOpen] = useState<StepId | null>(next);
  // Ticking a step whose prompt was never copied: most often a step not done.
  const [copied, setCopied] = useState<StepId[]>([]);
  const [doubt, setDoubt] = useState<StepId | null>(null);

  async function makePlan(regenerate = false) {
    setLoading(true);
    setNote(null);
    try {
      const res = await fetch("/api/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regenerate }),
      });
      const data = await res.json();
      if (data.plan) setSaved({ key: data.key, plan: data.plan });
      track("build_prompt_generated", { tool, regenerate, source: data.source ?? null });
      setNote(data.message ?? (data.plan ? null : "Impossible de préparer ton plan pour l'instant. Réessaie dans un moment."));
    } catch {
      setNote("Erreur réseau, réessaie dans un moment.");
    } finally {
      setLoading(false);
    }
  }

  // The tour starts the plan, then moves on while it is being written.
  const startRef = useRef<() => void>(() => {});
  useEffect(() => {
    startRef.current = () => {
      if (key && tool && !plan && !loading) makePlan();
    };
  });
  useEffect(() => {
    const onStart = () => startRef.current();
    const onOpen = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (GUIDE_STEPS.some((s) => s.id === id)) setOpen(id as StepId);
    };
    window.addEventListener(TOUR_EVENTS.generatePrompt, onStart);
    window.addEventListener(OPEN_STEP_EVENT, onOpen);
    return () => {
      window.removeEventListener(TOUR_EVENTS.generatePrompt, onStart);
      window.removeEventListener(OPEN_STEP_EVENT, onOpen);
    };
  }, []);

  function choose(patch: Partial<GuideChoices>) {
    const value = { ...(stored?.key === key ? stored : {}), ...patch, key };
    setStored(value);
    saveChoices(value);
    track("guide_choice", patch);
  }

  function finish(id: StepId) {
    const done = !checklist[id];
    if (done && !copied.includes(id) && doubt !== id) return setDoubt(id);
    setDoubt(null);
    toggle(id);
    if (!done) return;
    const following = GUIDE_STEPS.find((s) => s.id !== id && !checklist[s.id]);
    setOpen(following?.id ?? null);
    if (following) setTimeout(() => document.getElementById(`etape-${following.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 320);
  }

  if (!key || !tool)
    return (
      <p className="font-body text-[14px] leading-relaxed text-ink-muted">
        {!key ? "Choisis d'abord ton idée à l'étape 01 : tout le guide part d'elle." : "Choisis d'abord ton outil à l'étape 02 : les prompts s'écrivent pour lui."}
      </p>
    );

  if (!plan || !choices || loading)
    return (
      <div className="relative overflow-hidden rounded-[22px] border border-accent/25 bg-accent/[0.05] p-6 sm:p-8">
        <span aria-hidden className="absolute -right-16 -top-24 size-64 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative">
          {loading ? (
            <Preparing />
          ) : (
            <>
              <p className="font-display text-[21px] font-semibold leading-tight text-ink sm:text-[26px]">On prépare ton SaaS, écran par écran.</p>
              <p className="mt-2 max-w-lg font-body text-[14.5px] leading-relaxed text-ink-muted">
                L&apos;IA étudie ton idée et te dit ce qui marche le mieux pour elle : combien de questions, essai gratuit ou paiement direct, quel style. Tu choisis, elle écrit le prompt.
              </p>
              <Button showArrow={false} className="mt-5" onClick={() => makePlan()}>
                <Sparkles className="-mt-0.5 mr-1.5 inline size-4" /> Préparer mon plan
              </Button>
              {note && <p className="mt-3 font-body text-[13px] text-ink-muted">{note}</p>}
            </>
          )}
        </div>
      </div>
    );

  // Their link opens: the step is done, no need to ask.
  function published(id: StepId) {
    onOnline();
    if (!checklist[id]) toggle(id);
  }

  return (
    <div>
      {!online && !isAllInOne(tool) && (
        <div className="mb-6 rounded-[20px] border border-accent/40 bg-accent/[0.09] p-5">
          <p className="font-display text-[18px] font-semibold leading-snug text-ink">Tu n&apos;as pas encore de site ? Passe sur Lovable.</p>
          <p className="mt-1.5 font-body text-[15px] leading-relaxed text-ink-muted">Gratuit pour commencer, rien à installer. Tu touches un bouton, ton site apparaît, et il a son adresse aujourd&apos;hui.</p>
          <Button
            showArrow={false}
            className="mt-4 w-full sm:w-auto"
            onClick={() => {
              onTool("lovable");
              setOpen("site");
            }}
          >
            Continuer avec Lovable
          </Button>
        </div>
      )}
      {note && <p className="mb-4 rounded-[14px] border border-ink/10 bg-ink/[0.03] px-4 py-3 font-body text-[13px] text-ink-muted">{note}</p>}
      {PHASES.map((phase) => {
        const steps = GUIDE_STEPS.filter((s) => s.phase === phase.id);
        const done = steps.filter((s) => checklist[s.id]).length;
        return (
          <div key={phase.id} className="mt-9 first:mt-0">
            <div className="mb-3 flex items-end justify-between gap-4">
              <div>
                <h3 className="font-display text-[20px] font-semibold leading-tight text-ink">{phase.label}</h3>
                <p className="font-body text-[13px] text-ink-faint">{phase.sub}</p>
              </div>
              <span className="flex items-center gap-1.5" aria-label={`${done} étapes faites sur ${steps.length}`}>
                {steps.map((s) => (
                  <span key={s.id} className={cn("h-1.5 w-5 rounded-full transition-colors duration-500", checklist[s.id] ? "bg-success" : "bg-ink/12")} />
                ))}
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {steps.map((step) => {
                const isOpen = open === step.id;
                const checked = !!checklist[step.id];
                return (
                  <div
                    key={step.id}
                    id={`etape-${step.id}`}
                    className={cn(
                      "scroll-mt-20 rounded-[20px] border transition-colors duration-300",
                      isOpen ? "border-accent/40 bg-accent/[0.04]" : checked ? "border-success/25 bg-success/[0.04]" : "border-ink/10 bg-ink/[0.02]"
                    )}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpen(isOpen ? null : step.id)}
                      className="flex w-full items-center gap-3.5 p-4 text-left sm:px-5"
                    >
                      <span
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-full border font-display text-[14px] font-semibold",
                          checked ? "border-success bg-success text-canvas" : isOpen ? "border-accent bg-accent text-canvas" : "border-ink/15 text-ink-muted"
                        )}
                      >
                        {checked ? <Check className="size-4" strokeWidth={3} /> : GUIDE_STEPS.indexOf(step) + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-[16px] font-semibold leading-snug text-ink">{step.title}</span>
                        <span className="block font-body text-[13px] leading-snug text-ink-muted">{step.sub}</span>
                      </span>
                      {step.id === next && !isOpen && (
                        <span className="rounded-full bg-accent/15 px-2.5 py-1 font-body text-[11.5px] font-semibold text-accent">À faire</span>
                      )}
                      <ChevronDown className={cn("size-4 shrink-0 text-ink-faint transition-transform duration-300", isOpen && "rotate-180")} />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="px-4 pb-5 pt-1 sm:px-5">
                            <StepBody id={step.id} plan={plan} choices={choices} idea={idea} tool={tool} choose={choose} online={online} onPublished={() => published(step.id)} onCopied={() => setCopied((all) => [...all, step.id])} />
                            {doubt === step.id && !checked ? (
                              <div role="alert" className="mt-5 rounded-[16px] border border-amber-300/40 bg-amber-300/[0.07] p-4">
                                <p className="font-body text-[16px] font-semibold text-ink">Tu n&apos;as pas copié le texte de cette étape.</p>
                                <p className="mt-1 font-body text-[15px] leading-relaxed text-ink-muted">Ton outil l&apos;a vraiment faite, et tu vois le résultat ? Sinon, touche « Copier le texte » juste au-dessus et colle-le dans ton outil.</p>
                                <div className="mt-4 flex flex-wrap gap-3">
                                  <Button size="sm" showArrow={false} onClick={() => setDoubt(null)}>Pas encore, je la fais</Button>
                                  <Button size="sm" variant="secondary" showArrow={false} onClick={() => finish(step.id)}>Oui, je vois le résultat</Button>
                                </div>
                              </div>
                            ) : (
                            <button
                              type="button"
                              onClick={() => finish(step.id)}
                              className={cn(
                                "mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[16px] border px-4 font-body text-[14.5px] font-semibold transition-colors",
                                checked ? "border-success/30 bg-success/10 text-success" : "border-ink/15 text-ink hover:border-success/50 hover:bg-success/[0.06]"
                              )}
                            >
                              <Check className="size-4 shrink-0" strokeWidth={3} /> {step.check}
                            </button>
                            )}
                            {!checked && (
                              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2.5">
                                <AskCoach question={`Je suis à l'étape « ${step.title} » de mon SaaS et ça bloque. Voici ce qui s'affiche : `} other="Ça bloque ? Écris-nous">Une erreur ? Montre-la au coach</AskCoach>
                                {step.id === "deploy" && !isAllInOne(tool) && <GoTo href="/espace/lancement">Le faire avec le Pilote auto</GoTo>}
                                {step.id === "deploy" && !isAllInOne(tool) && <GoTo href="/espace/site">Il est en ligne : mettre mon lien</GoTo>}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      <button type="button" onClick={() => makePlan(true)} className="mt-6 flex items-center gap-1.5 font-body text-[13px] text-ink-faint hover:text-ink">
        <RefreshCw className="size-3.5" /> Refaire mon plan avec l&apos;IA
      </button>
    </div>
  );
}

const PREPARING = ["On étudie ton idée et tes clients", "On choisit les questions de l'onboarding", "On compare essai gratuit et paiement direct", "On découpe tes fonctionnalités"];

function Preparing() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setAt((n) => Math.min(n + 1, PREPARING.length - 1)), 5000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div role="status">
      <p className="font-display text-[20px] font-semibold text-ink">Ton plan se prépare</p>
      <ul className="mt-4 flex flex-col gap-3">
        {PREPARING.map((label, i) => (
          <li key={label} className={cn("flex items-center gap-3 font-body text-[14.5px] transition-opacity duration-500", i > at ? "opacity-35" : "text-ink")}>
            {i < at ? <Check className="size-4 text-success" strokeWidth={3} /> : i === at ? <Loader2 className="size-4 animate-spin text-accent" /> : <span className="size-4 rounded-full border border-ink/25" />}
            {label}
          </li>
        ))}
      </ul>
      <p className="mt-4 font-body text-[12.5px] text-ink-faint">Moins d&apos;une minute. Reste sur la page.</p>
    </div>
  );
}

// ───────────────────────── One step

type BodyProps = { id: StepId; plan: GuidePlan; choices: GuideChoices; idea: string; tool: string; choose: (patch: Partial<GuideChoices>) => void; onCopied: () => void; online: boolean; onPublished: () => void };

function StepBody({ id, plan, choices, idea, tool, choose, onCopied, online, onPublished }: BodyProps) {
  const [feature, setFeature] = useState(0);
  const text = stepPrompt(id, { plan, c: choices, idea, tool }, feature);
  const keys = stepKeys(id, choices, tool);
  const links = stepLinks(id, choices, tool);
  const allInOne = isAllInOne(tool);
  const toolInfo = CODE_TOOLS.find((t) => t.id === tool);

  return (
    <div className="flex flex-col gap-5">
      {id === "site" && (
        <Choice title="Quel style pour ton site ?" options={STYLES} value={choices.style} best={plan.style} why={plan.style_why} onPick={(style) => choose({ style: style as GuideChoices["style"] })} preview={(o) => <StylePreview id={o} accent={plan.accent_color} />} />
      )}
      {id === "login" && (
        <Choice title="Comment tes clients se connectent ?" options={LOGINS} value={choices.login} best={plan.login} why={plan.login_why} onPick={(login) => choose({ login: login as GuideChoices["login"] })} />
      )}
      {id === "onboarding" && <Questions plan={plan} count={choices.questions} onPick={(questions) => choose({ questions })} />}
      {id === "paywall" && (
        <>
          <Choice title="Essai gratuit ou paiement direct ?" options={PAYWALLS} value={choices.paywall} best={plan.paywall} why={plan.paywall_why} onPick={(paywall) => choose({ paywall: paywall as GuideChoices["paywall"] })} />
          {choices.paywall === "essai" && <TrialLength value={choices.trial} best={plan.trial_days} onPick={(trial) => choose({ trial })} />}
          <Price value={choices.price} best={plan.price} onPick={(price) => choose({ price })} />
        </>
      )}
      {id === "premium" && <Facts title="La première victoire de ton client" lead={plan.first_win} items={plan.screens} />}
      {id === "features" && (
        <div>
          <p className="font-display text-[17px] font-semibold text-ink">Une à la fois, la plus importante d&apos;abord.</p>
          <div className="mt-3 flex flex-col gap-2">
            {plan.features.map((f, i) => (
              <button
                key={f.name}
                type="button"
                aria-pressed={i === feature}
                onClick={() => setFeature(i)}
                className={cn("flex gap-3 rounded-[16px] border p-3.5 text-left transition-colors", i === feature ? "border-accent/50 bg-accent/[0.08]" : "border-ink/10 hover:border-ink/25")}
              >
                <span className={cn("font-display text-[15px] font-semibold", i === feature ? "text-accent" : "text-ink-faint")}>{i + 1}</span>
                <span>
                  <span className="block font-body text-[14.5px] font-semibold text-ink">{f.name}</span>
                  <span className="mt-0.5 block font-body text-[13px] leading-snug text-ink-muted">{f.what}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {id === "auth" && !allInOne && (
        <>
          <Choice title="Où vivent les données ?" options={DATA} value={choices.data} best="supabase" why="Le plus simple pour démarrer, et c'est ce qu'on utilise pour nos propres SaaS." onPick={(data) => choose({ data: data as GuideChoices["data"] })} />
          <p className="font-body text-[13px] leading-relaxed text-ink-muted">
            Tu préfères qu&apos;on crée la base pour toi ? C&apos;est dans le{" "}
            <Link href="/espace/lancement" className="text-accent underline underline-offset-2">
              Pilote auto
            </Link>
            .
          </p>
        </>
      )}
      {id === "deploy" && !allInOne && (
        <Choice title="Où mettre ton site en ligne ?" options={HOSTING} value={choices.host} best={BEST_HOST} why={BEST_HOST === "saasfounder" ? "Aucun compte à créer : tu déposes ton site dans ton espace, et il a son adresse." : "Rien à administrer : tu modifies, c'est en ligne. On l'utilise aussi."} onPick={(host) => choose({ host: host as GuideChoices["host"] })} />
      )}

      {(keys.length > 0 || links.length > 0) && <Keys keys={keys} links={links} />}
      <PromptCard label={GUIDE_STEPS.find((s) => s.id === id)!.title} text={text} toolName={toolInfo?.name ?? "ton outil"} url={TOOL_CHAT[tool] ?? toolInfo?.url ?? "https://claude.ai"} message={id === "share"} startUrl={id === "site" && tool === "lovable" ? lovableStart(text) : null} onCopied={onCopied} />
      {allInOne && (id === "site" || id === "deploy") && <PublishCard toolName={toolInfo?.name ?? "ton outil"} domain={tool === "lovable" ? "lovable.app" : "replit.app"} online={online} onPublished={onPublished} />}
      {id === "deploy" && !allInOne && choices.host === "saasfounder" && <Button href="/espace/site" className="w-full">Mettre mon site en ligne</Button>}
      {CHECKLIST_HELP[id] && (
        <details className="group">
          <summary className="cursor-pointer list-none font-body text-[13.5px] font-medium text-ink-muted hover:text-ink">
            <ChevronDown className="-mt-0.5 mr-1 inline size-4 transition-transform group-open:rotate-180" /> Quoi vérifier avant de cocher
          </summary>
          <div className="mt-3">
            <Steps steps={CHECKLIST_HELP[id]} />
          </div>
        </details>
      )}
    </div>
  );
}

function Best({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-accent px-2.5 py-0.5 font-body text-[11px] font-bold text-canvas", className)}>
      <Sparkles className="size-3" /> Recommandé pour toi
    </span>
  );
}

function Choice({
  title,
  options,
  value,
  best,
  why,
  onPick,
  preview,
}: {
  title: string;
  options: GuideOption[];
  value: string;
  best: string;
  why: string;
  onPick: (id: string) => void;
  preview?: (id: string) => React.ReactNode;
}) {
  return (
    <div role="group" aria-label={title}>
      <p className="font-display text-[17px] font-semibold text-ink">{title}</p>
      <div className={cn("mt-4 grid gap-x-3 gap-y-4", options.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={o.id === value}
            onClick={() => onPick(o.id)}
            className={cn("relative rounded-[18px] border p-4 text-left transition-all duration-300", o.id === value ? "border-accent bg-accent/[0.1]" : "border-ink/12 hover:border-ink/30")}
          >
            {o.id === best && <Best className="absolute -top-2.5 left-3.5" />}
            {preview?.(o.id)}
            <span className="flex items-center justify-between gap-2">
              <span className="font-display text-[15.5px] font-semibold text-ink">{o.label}</span>
              {o.id === value && <Check className="size-4 text-accent" strokeWidth={3} />}
            </span>
            <span className="mt-1 block font-body text-[13px] leading-snug text-ink-muted">{o.desc}</span>
          </button>
        ))}
      </div>
      <Why>{why}</Why>
    </div>
  );
}

function Why({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-3 font-body text-[13.5px] leading-relaxed text-ink-muted">
      <span className="font-semibold text-accent">Pourquoi : </span>
      {children}
    </p>
  );
}

/** A tiny page in the style being offered. */
function StylePreview({ id, accent }: { id: string; accent: string }) {
  const color = /^#[0-9a-f]{6}$/i.test(accent) ? accent : "#2563eb";
  const dark = id === "sombre";
  return (
    <span
      aria-hidden
      className="mb-3 flex h-[84px] flex-col justify-end gap-1.5 overflow-hidden rounded-[12px] p-3"
      style={{ background: dark ? `radial-gradient(90% 90% at 80% 0%, ${color}66, #0c0e14)` : id === "vivant" ? `linear-gradient(135deg, ${color}, ${color}88)` : `linear-gradient(180deg, #ffffff, ${color}22)` }}
    >
      <span className="h-2.5 w-3/4 rounded-full" style={{ background: id === "clair" ? "#12141c" : "#ffffff" }} />
      <span className="h-1.5 w-1/2 rounded-full opacity-50" style={{ background: id === "clair" ? "#12141c" : "#ffffff" }} />
      <span className="mt-1 h-3.5 w-12 rounded-full" style={{ background: id === "vivant" ? "#ffffff" : color }} />
    </span>
  );
}

function Questions({ plan, count, onPick }: { plan: GuidePlan; count: number; onPick: (n: number) => void }) {
  return (
    <div role="group" aria-label="Nombre de questions">
      <p className="font-display text-[17px] font-semibold text-ink">Combien de questions tu poses ?</p>
      <div className="mt-5 grid grid-cols-4 gap-2 sm:gap-3">
        {QUESTION_COUNTS.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={n === count}
            aria-label={`${n} questions${n === plan.questions_count ? ", recommandé" : ""}`}
            onClick={() => onPick(n)}
            className={cn("relative rounded-[18px] border py-4 text-center transition-all duration-300", n === count ? "border-accent bg-accent/[0.12]" : "border-ink/12 hover:border-ink/30")}
          >
            {n === plan.questions_count && (
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-accent px-2 py-0.5 font-body text-[10.5px] font-bold text-canvas">Conseillé</span>
            )}
            <span className={cn("font-display text-[28px] font-semibold leading-none", n === count ? "text-accent" : "text-ink")}>{n}</span>
          </button>
        ))}
      </div>
      <Why>
        pour ton SaaS, le mieux est {plan.questions_count} questions. {plan.questions_why}
      </Why>
      <ol className="mt-4 flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {plan.questions.slice(0, count).map((q, i) => (
            <motion.li
              key={q.question}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28 }}
              className="overflow-hidden"
            >
              <div className="rounded-[16px] border border-ink/10 bg-black/25 p-3.5">
                <p className="font-body text-[14.5px] font-semibold leading-snug text-ink">
                  <span className="mr-2 text-accent">{i + 1}</span>
                  {q.question}
                </p>
                <p className="mt-2 flex flex-wrap gap-1.5">
                  {q.options.map((o) => (
                    <span key={o} className="rounded-full bg-ink/[0.07] px-2.5 py-1 font-body text-[12px] text-ink-muted">
                      {o}
                    </span>
                  ))}
                </p>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
      <p className="mt-3 font-body text-[13.5px] leading-relaxed text-ink-muted">
        <span className="font-semibold text-ink">À la fin, il voit : </span>
        {plan.onboarding_result}
      </p>
    </div>
  );
}

function TrialLength({ value, best, onPick }: { value: number; best: number; onPick: (n: number) => void }) {
  return (
    <div role="group" aria-label="Durée de l'essai">
      <p className="font-display text-[17px] font-semibold text-ink">Combien de jours d&apos;essai ?</p>
      <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
        {TRIAL_DAYS.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={n === value}
            aria-label={`${n} jours${n === best ? ", conseillé" : ""}`}
            onClick={() => onPick(n)}
            className={cn("relative rounded-[18px] border py-4 text-center transition-all duration-300", n === value ? "border-accent bg-accent/[0.12]" : "border-ink/12 hover:border-ink/30")}
          >
            {n === best && <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-accent px-2 py-0.5 font-body text-[10.5px] font-bold text-canvas">Conseillé</span>}
            <span className={cn("block font-display text-[28px] font-semibold leading-none", n === value ? "text-accent" : "text-ink")}>{n}</span>
            <span className="mt-1 block font-body text-[12.5px] text-ink-muted">jours</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Price({ value, best, onPick }: { value: number; best: number; onPick: (n: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  function commit() {
    const n = Number(draft.replace(",", "."));
    if (n > 0 && n < 10000) onPick(n);
    else setDraft(String(value));
  }
  return (
    <label className="flex items-center justify-between gap-4 rounded-[18px] border border-ink/12 p-4">
      <span>
        <span className="block font-display text-[15.5px] font-semibold text-ink">Ton prix par mois</span>
        <span className="block font-body text-[13px] text-ink-muted">On te conseille {best.toLocaleString("fr-FR")}&nbsp;€.</span>
      </span>
      <span className="flex items-center gap-1.5 font-display text-[24px] font-semibold text-ink">
        <input
          inputMode="decimal"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="w-24 rounded-[12px] border border-ink/15 bg-ink/[0.04] px-3 py-2 text-right outline-none focus:border-accent"
        />
        €
      </span>
    </label>
  );
}

function Facts({ title, lead, items }: { title: string; lead: string; items: string[] }) {
  return (
    <div>
      <p className="font-body text-[13px] text-ink-faint">{title}</p>
      <p className="mt-1 font-display text-[18px] font-semibold leading-snug text-ink">{lead}</p>
      <ul className="mt-3 flex flex-col gap-1.5">
        {items.map((i) => (
          <li key={i} className="flex gap-2.5 font-body text-[14px] leading-snug text-ink-muted">
            <Check className="mt-0.5 size-4 shrink-0 text-accent" /> {i}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Keys({ keys, links }: { keys: ReturnType<typeof stepKeys>; links: ReturnType<typeof stepLinks> }) {
  return (
    <div className="rounded-[18px] border border-ink/12 p-4">
      <p className="flex items-center gap-2 font-display text-[16px] font-semibold text-ink">
        <KeyRound className="size-4 text-accent" /> {keys.length ? "Tes clés, à un clic" : "Les pages à ouvrir"}
      </p>
      {links.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {links.map((l) => (
            <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="flex min-h-[40px] items-center gap-1 rounded-full border border-ink/15 px-3.5 font-body text-[13px] font-medium text-ink hover:border-accent/50">
              {l.label} <ArrowUpRight className="size-3.5 text-accent" />
            </a>
          ))}
        </div>
      )}
      {keys.length > 0 && (
        <ul className="mt-3 flex flex-col divide-y divide-ink/8">
          {keys.map((k) => (
            <li key={k.name} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
              <span className="min-w-0 flex-1 basis-[220px]">
                <span className="block break-all font-mono text-[12.5px] text-ink">{k.name}</span>
                <span className="mt-0.5 flex items-center gap-1 font-body text-[12.5px] text-ink-muted">
                  {k.secret && <LockKeyhole className="size-3 shrink-0 text-accent" />}
                  {k.what}
                </span>
              </span>
              <CopyButton text={k.name} />
              <a href={k.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full bg-accent/15 px-3 py-1.5 font-body text-[12.5px] font-semibold text-accent hover:bg-accent/25">
                Trouver <ArrowUpRight className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>
      )}
      {keys.some((k) => k.secret) && (
        <p className="mt-1 flex gap-2 font-body text-[12.5px] leading-relaxed text-ink-muted">
          <LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-accent" /> Une clé avec un cadenas ne se colle jamais dans une conversation, même avec l&apos;IA.
        </p>
      )}
    </div>
  );
}

/** Opens Lovable with the prompt already written (docs.lovable.dev, « Build with URL »); null when the link would be too long. */
function lovableStart(text: string) {
  const url = `https://lovable.dev/#prompt=${encodeURIComponent(text)}`;
  return url.length < 30_000 ? url : null;
}

/** Their first win: the site gets a public address, and we check it opens. */
function PublishCard({ toolName, domain, online, onPublished }: { toolName: string; domain: string; online: boolean; onPublished: () => void }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function check(event: React.FormEvent) {
    event.preventDefault();
    if (!url.trim() || busy) return;
    if (/(^|\/\/|\.)(lovable\.dev|replit\.com)(\/|$)/i.test(url)) return setNote(`C'est la page de ton projet, pas ton site. Touche « Publish » dans ${toolName} : il te donne une adresse en .${domain}.`);
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch("/api/site", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: url.trim() }) });
      const data = await res.json();
      if (!res.ok || !data.site) return setNote(data.message ?? "Ça n'a pas marché, réessaie.");
      if (!data.site.report?.reachable) return setNote(`Ton site ne s'ouvre pas encore. ${data.site.report?.problem ?? ""} Touche « Publish » dans ${toolName}, puis recopie l'adresse.`);
      track("first_site_online", { tool: toolName });
      onPublished();
    } catch {
      setNote("Erreur réseau, réessaie.");
    } finally {
      setBusy(false);
    }
  }

  if (online)
    return (
      <div className="rounded-[18px] border border-success/35 bg-success/[0.07] p-4">
        <p className="flex items-center gap-2 font-display text-[17px] font-semibold text-success"><Check className="size-5" strokeWidth={3} /> Ton site est en ligne. Bravo !</p>
        <p className="mt-1.5 font-body text-[15px] leading-relaxed text-ink-muted">Après chaque changement, touche « Publish » dans {toolName} : ton site se met à jour.</p>
        <GoTo href="/espace/site" className="mt-2">Voir mon site</GoTo>
      </div>
    );

  return (
    <div className="rounded-[18px] border border-accent/40 bg-accent/[0.08] p-4 sm:p-5">
      <p className="font-display text-[18px] font-semibold leading-snug text-ink">Ton site est apparu ? Mets-le en ligne.</p>
      <ol className="mt-3 flex flex-col gap-2 font-body text-[15px] leading-relaxed text-ink">
        {[`Dans ${toolName}, touche « Publish » en haut à droite.`, "Touche encore « Publish » dans la fenêtre qui s'ouvre.", `Copie l'adresse en .${domain} et colle-la ici.`].map((line, i) => (
          <li key={line} className="flex gap-3"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-ink/10 font-display text-[13px] font-semibold">{i + 1}</span>{line}</li>
        ))}
      </ol>
      <form onSubmit={check} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input value={url} onChange={(e) => setUrl(e.target.value)} aria-label="L'adresse de ton site" inputMode="url" autoCapitalize="none" autoCorrect="off" placeholder={`mon-site.${domain}`} className="h-13 min-h-13 min-w-0 rounded-full border border-ink/15 bg-canvas px-5 font-body text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-accent sm:flex-1" />
        <Button showArrow={false} disabled={busy || !url.trim()}>{busy ? <Loader2 className="size-5 animate-spin" /> : "Voir mon site en ligne"}</Button>
      </form>
      {note && <p role="alert" className="mt-3 font-body text-[15px] leading-relaxed text-amber-300">{note}</p>}
    </div>
  );
}

function PromptCard({ label, text, toolName, url, message, startUrl, onCopied }: { label: string; text: string; toolName: string; url: string; message: boolean; /** Opens the tool with the text already in it. */ startUrl: string | null; onCopied: () => void }) {
  const [full, setFull] = useState(false);
  const [copied, setCopied] = useState(false);
  const [once, setOnce] = useState(false);

  async function copy() {
    onCopied();
    setOnce(true);
    try {
      await navigator.clipboard.writeText(text);
      track("prompt_copied", { label });
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setFull(true); // clipboard blocked: the text can still be selected
    }
  }

  return (
    <div className="overflow-hidden rounded-[18px] border border-ink/12 bg-black/35">
      <p className="px-4 pt-4 font-display text-[16px] font-semibold text-ink">{message ? "Ton message" : startUrl ? `Le texte qui crée ton site dans ${toolName}` : `Le texte à coller dans ${toolName}`}</p>
      <div className={cn("relative", !full && "max-h-[168px] overflow-hidden")}>
        <pre className="whitespace-pre-wrap break-words px-4 py-3 font-mono text-[12.5px] leading-relaxed text-ink/85">{full ? text : text.slice(Math.max(0, text.indexOf("# À faire")))}</pre>
        {!full && <span aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#07090c] to-transparent" />}
      </div>
      <div className="flex flex-col gap-3 border-t border-ink/8 p-4">
        {startUrl && (
          <>
            <a
              href={startUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                onCopied();
                track("prompt_copied", { label, opened: toolName });
                void navigator.clipboard?.writeText(text).catch(() => {});
              }}
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-[16px] bg-accent px-4 font-display text-[16.5px] font-semibold text-canvas transition-transform active:scale-[0.98]"
            >
              <Sparkles className="size-[18px]" /> Créer mon site dans {toolName}
            </a>
            <p className="font-body text-[14.5px] leading-relaxed text-ink-muted">{toolName} s&apos;ouvre avec ton texte déjà écrit. Crée ton compte gratuit, puis envoie. Si la case est vide, colle : on a aussi copié le texte.</p>
          </>
        )}
        <button type="button" onClick={copy} className={cn("flex min-h-[52px] items-center justify-center gap-2 rounded-[16px] px-4 font-display text-[15.5px] font-semibold transition-transform active:scale-[0.98]", startUrl ? "border border-ink/15 text-ink" : "bg-accent text-canvas")}>
          {copied ? <Check className="size-[18px]" strokeWidth={3} /> : <Copy className="size-[18px]" />}
          {copied ? (message ? "Copié" : "Copié") : message ? "Copier le message" : "Copier le texte"}
        </button>
        {once && !message && (
          <div role="status" className="rounded-[16px] border border-success/35 bg-success/[0.07] p-4">
            <p className="font-body text-[16px] font-semibold text-ink">C&apos;est copié. Maintenant :</p>
            <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-5 font-body text-[15px] leading-relaxed text-ink">
              <li>Ouvre {toolName}{startUrl ? "" : ", puis ton projet,"} avec le bouton en dessous.</li>
              <li>Appuie longtemps dans la case où on écrit, puis « Coller ». Sur ordinateur : Ctrl + V (ou Cmd + V).</li>
              <li>Envoie, et attends qu&apos;il ait fini.</li>
              <li>Reviens ici et coche l&apos;étape.</li>
            </ol>
            <a href={url} target="_blank" rel="noopener noreferrer" className="mt-4 flex min-h-[48px] items-center justify-center gap-1.5 rounded-[14px] bg-ink px-4 font-body text-[15px] font-semibold text-canvas">
              Ouvrir {toolName} <ArrowUpRight className="size-4" />
            </a>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => setFull((f) => !f)} className="font-body text-[13px] text-ink-muted hover:text-ink">
            {full ? "Réduire" : "Tout lire"}
          </button>
          {!message && (
            <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 font-body text-[13.5px] font-semibold text-accent hover:underline">
              Ouvrir {toolName} <ArrowUpRight className="size-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
