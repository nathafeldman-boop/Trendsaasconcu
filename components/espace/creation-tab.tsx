"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  ChevronDown,
  Layers,
  Lightbulb,
  Loader2,
  type LucideIcon,
  Code2,
  Rocket,
  Sparkles,
  RefreshCw,
  PartyPopper,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/ui/brand-logo";
import { HERO_IDEA_STORAGE_KEY } from "@/components/landing/hero-prompt";
import { createClient } from "@/lib/supabase/client";
import {
  CHECKLIST_ITEMS,
  CODE_TOOLS,
  IDEA_SUGGESTIONS,
  type ToolOption,
} from "@/lib/espace/content";
import { ideaToText, type SaasIdea } from "@/lib/espace/ideas";
import { creationRecommendations } from "@/lib/espace/recommendations";
import { WelcomeTour } from "@/components/vsl/welcome-tour";
import { TOUR_EVENTS } from "@/lib/espace/tour";
import { BuildGuide, type SavedPlan } from "@/components/espace/build-guide";
import { GUIDE_STEPS, PHASES, type StoredChoices } from "@/lib/espace/guide";
import { Recommendations } from "@/components/espace/recommendations";
import { PromptBlock, scrollToSection, StatusChip, TabHeader } from "@/components/espace/kit";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/track";
import { LAUNCHED_EVENT } from "@/components/espace/day-check";
import { PROJECT_OFFERS } from "@/lib/projects/offers";
import { AskCoach, GoTo } from "@/components/espace/shortcuts";

export type BuilderState = {
  has_idea: boolean | null;
  idea_text: string;
  chosen_tool: string | null;
  checklist: Record<string, boolean>;
  mvp_launched: boolean;
  /** Launched with the rule known: the idea is fixed (migration 0063). */
  launched_at?: string | null;
};

/** Must match the cache key /api/prompt computes server-side. */
function promptKey(tool: string | null, idea: string) {
  return `${tool ?? "autre"}::${idea.trim().slice(0, 2000)}`;
}

export function CreationTab({
  userId,
  firstName,
  checkoutSuccess,
  hasExistingSaas,
  autopilotStarted,
  initialBuilder,
  initialIdeas,
  initialPrompt,
  initialPlan,
  initialChoices,
  stripe,
}: {
  userId: string;
  firstName: string | null;
  checkoutSuccess: boolean;
  hasExistingSaas: boolean;
  autopilotStarted: boolean;
  initialBuilder: BuilderState;
  initialIdeas: SaasIdea[] | null;
  initialPrompt: { text: string; key: string } | null;
  initialPlan: SavedPlan | null;
  initialChoices: StoredChoices | null;
  /** "ask": their payments step is done and their plan can read their Stripe, not connected yet. */
  stripe?: "ask" | null;
}) {
  const [builder, setBuilder] = useState<BuilderState>(initialBuilder);
  const [saveError, setSaveError] = useState(false);

  async function persist(patch: Partial<BuilderState>) {
    // The date itself is set by the database.
    setBuilder((b) => ({ ...b, ...patch, ...(patch.mvp_launched && !b.mvp_launched ? { launched_at: new Date().toISOString() } : {}) }));
    await save(patch);
  }

  async function save(patch: Partial<BuilderState> & { guide_choices?: StoredChoices }) {
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.from("builder_progress").upsert({ user_id: userId, ...patch });
    setSaveError(!!error);
  }

  // The cinematic tour (CinemaTour) drives this tab through window events.
  const persistRef = useRef(persist);
  const lockedRef = useRef(false);
  useEffect(() => {
    lockedRef.current = Boolean(builder.launched_at);
    persistRef.current = persist;
  });
  useEffect(() => {
    const onTool = (e: Event) => {
      const tool = (e as CustomEvent<string>).detail;
      if (CODE_TOOLS.some((t) => t.id === tool)) persistRef.current({ chosen_tool: tool });
    };
    const onReset = () => persistRef.current({ checklist: {}, mvp_launched: false });
    // « Je lance un deuxième SaaS » once the first is launched: that is a second project.
    const onSecond = () => (lockedRef.current ? window.location.assign("/espace/projets") : onReset());
    window.addEventListener(TOUR_EVENTS.chooseTool, onTool);
    window.addEventListener(TOUR_EVENTS.resetChecklist, onSecond);
    return () => {
      window.removeEventListener(TOUR_EVENTS.chooseTool, onTool);
      window.removeEventListener(TOUR_EVENTS.resetChecklist, onSecond);
    };
  }, []);

  function toggle(id: string) {
    track("checklist_toggled", { item: id, done: !builder.checklist[id] });
    persist({ checklist: { ...builder.checklist, [id]: !builder.checklist[id] } });
  }

  const recs = useMemo(
    () =>
      creationRecommendations({
        idea: builder.idea_text,
        tool: builder.chosen_tool,
        checklist: builder.checklist,
        mvpLaunched: builder.mvp_launched,
        hasExistingSaas,
        autopilotStarted,
      }),
    [builder, hasExistingSaas, autopilotStarted]
  );

  const stages = [
    { id: "idee", label: "Idée", done: !!builder.idea_text },
    { id: "code", label: "Outil", done: !!builder.chosen_tool },
    ...PHASES.map((phase) => {
      const steps = GUIDE_STEPS.filter((s) => s.phase === phase.id);
      return { id: `etape-${steps[0].id}`, label: phase.label, done: steps.every((s) => builder.checklist[s.id]) };
    }),
  ];
  const doneCount =
    Number(!!builder.idea_text) +
    Number(!!builder.chosen_tool) +
    CHECKLIST_ITEMS.filter((item) => builder.checklist[item.id]).length +
    Number(builder.mvp_launched);
  const progress = Math.round((doneCount / (CHECKLIST_ITEMS.length + 3)) * 100);

  return (
    <div className="mx-auto flex max-w-[940px] flex-col gap-7 px-4 pb-8 pt-2 sm:gap-8 sm:px-8 sm:py-8 lg:px-12 lg:py-12">
      <TabHeader
        eyebrow="Création de SaaS"
        title={firstName ? `${firstName}, on construit ton SaaS.` : "On construit ton SaaS."}
        sub="De l'idée à la mise en ligne, une étape à la fois. À chaque étape, on te dit quoi choisir et on t'écrit le prompt."
      >
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <ProgressRing value={progress} />
          <WelcomeTour openOnArrival={checkoutSuccess} />
        </div>
      </TabHeader>

      {checkoutSuccess && (
        <div className="rounded-[18px] border border-success/30 bg-success/10 p-4 font-body text-[14px] text-success">
          Paiement confirmé, merci ! Ton accès est actif : tout l&apos;espace est à toi.
        </div>
      )}
      {saveError && (
        <p className="font-body text-[13px] text-red-400">
          Ta progression n&apos;a pas pu être enregistrée. Vérifie ta connexion et réessaie.
        </p>
      )}

      <nav data-tour="stages" aria-label="Étapes" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {stages.map((stage, i) => (
          <button
            key={stage.id}
            type="button"
            onClick={() => scrollToSection(stage.id.startsWith("etape-") && !document.getElementById(stage.id) ? "guide" : stage.id)}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 font-body text-[13px] transition-colors",
              stage.done
                ? "border-success/30 bg-success/10 text-success"
                : "border-ink/12 text-ink-muted hover:border-accent/40 hover:text-ink"
            )}
          >
            {stage.done ? <Check className="size-3.5" strokeWidth={3} /> : <span className="font-mono text-[11px]">{i + 1}</span>}
            {stage.label}
          </button>
        ))}
      </nav>

      <div data-tour="recs">
        <Recommendations items={recs} />
      </div>

      <IdeaSection builder={builder} persist={persist} initialIdeas={initialIdeas} />
      <CodeSection builder={builder} persist={persist} />

      <Section
        id="guide"
        num="03"
        icon={Layers}
        title="Ton SaaS, étape par étape"
        sub="D'abord ce que tes clients voient, ensuite ce qui le fait tourner. Une question, un prompt, et tu avances."
        done={CHECKLIST_ITEMS.every((item) => builder.checklist[item.id])}
      >
        <div data-tour="build-prompt">
          <BuildGuide
            idea={builder.idea_text}
            tool={builder.chosen_tool}
            checklist={builder.checklist}
            toggle={toggle}
            initialPlan={initialPlan}
            initialChoices={initialChoices}
            saveChoices={(guide_choices) => save({ guide_choices })}
          />
        </div>
        {initialPrompt?.key === promptKey(builder.chosen_tool, builder.idea_text) && (
          <details className="mt-6">
            <summary className="cursor-pointer font-body text-[13px] text-ink-faint hover:text-ink">Revoir ton ancien prompt en un seul bloc</summary>
            <div className="mt-3">
              <PromptBlock label="Ancien prompt de build" text={initialPrompt.text} tall />
            </div>
          </details>
        )}
      </Section>

      {stripe === "ask" && (builder.checklist.payment || builder.mvp_launched) && <ConnectStripe />}

      <LaunchSection builder={builder} persist={persist} />
    </div>
  );
}

// ───────────────────────── Layout pieces

function Section({
  id,
  num,
  icon: Icon,
  title,
  sub,
  done,
  children,
}: {
  id: string;
  num: string;
  icon: LucideIcon;
  title: string;
  sub: string;
  done: boolean;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="glass-panel scroll-mt-16 rounded-[26px] p-5 sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-accent/25 sm:size-12 sm:rounded-[14px] bg-accent/10 text-accent">
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[11px] tracking-[0.18em] text-ink-faint">ÉTAPE {num}</span>
            <StatusChip done={done} />
          </div>
          <h2 className="mt-1.5 font-display text-[22px] font-semibold leading-tight text-ink">{title}</h2>
          <p className="mt-1 font-body text-[14px] leading-relaxed text-ink-muted">{sub}</p>
        </div>
      </div>
      <div className="mt-5 sm:mt-6">{children}</div>
    </motion.section>
  );
}

function ProgressRing({ value }: { value: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
        <motion.circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={false}
          animate={{ strokeDashoffset: c - (c * value) / 100 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          style={{ filter: "drop-shadow(0 0 6px var(--color-accent))" }}
        />
      </svg>
      <div>
        <p className="font-display text-[22px] font-semibold text-ink">{value}%</p>
        <p className="font-body text-[12px] text-ink-faint">de ton lancement</p>
      </div>
    </div>
  );
}

function ToolMark({ tool }: { tool: ToolOption }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-ink/10 bg-ink/[0.04]">
      {tool.brand ? (
        <BrandLogo brand={tool.brand} className="size-5" />
      ) : (
        <span className="font-display text-[16px] font-semibold text-ink-muted">{tool.name[0]}</span>
      )}
    </span>
  );
}

// ───────────────────────── 01 · Idée

type Persist = (patch: Partial<BuilderState>) => Promise<void>;

function IdeaSection({
  builder,
  persist,
  initialIdeas,
}: {
  builder: BuilderState;
  persist: Persist;
  initialIdeas: SaasIdea[] | null;
}) {
  const [mode, setMode] = useState<"view" | "mine" | "ai">(builder.idea_text ? "view" : initialIdeas?.length ? "ai" : "mine");
  const [draft, setDraft] = useState(builder.idea_text);
  const [ideas, setIdeas] = useState<SaasIdea[] | null>(initialIdeas);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  function openMine() {
    setMode("mine");
    if (!draft.trim()) {
      try {
        // Whatever they typed in the landing page's idea box.
        const fromHero = window.localStorage.getItem(HERO_IDEA_STORAGE_KEY);
        if (fromHero) setDraft(fromHero);
      } catch {
        // storage unavailable: start from an empty field
      }
    }
  }

  async function findIdeas(regenerate = false) {
    setMode("ai");
    setLoading(true);
    setNote(null);
    try {
      const res = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regenerate }),
      });
      const data = await res.json();
      track("ideas_generated", { regenerate, source: data.source ?? null, ok: Array.isArray(data.ideas) && data.ideas.length > 0 });
      if (Array.isArray(data.ideas) && data.ideas.length) {
        setIdeas(data.ideas);
      } else {
        setNote(data.message ?? "L'IA n'a pas pu proposer d'idées pour l'instant. Réessaie dans un moment, ou pars d'une de ces pistes :");
      }
    } catch {
      setNote("Erreur réseau. Réessaie dans un moment, ou pars d'une de ces pistes :");
    } finally {
      setLoading(false);
    }
  }

  async function save(text: string, hasIdea: boolean) {
    const idea = text.trim().slice(0, 2000);
    if (!idea) return;
    setDraft(idea);
    track("idea_saved", { source: hasIdea ? "own" : "ai" });
    await persist({ idea_text: idea, has_idea: hasIdea });
    setMode("view");
  }

  return (
    <Section
      id="idee"
      num="01"
      icon={Lightbulb}
      title="Ton idée"
      sub="Pour qui, quel problème, combien ça leur coûte aujourd'hui. Tout le reste en découle."
      done={!!builder.idea_text}
    >
      {mode === "view" && builder.idea_text ? (
        <div>
          <div className="rounded-[18px] border border-accent/25 bg-accent/[0.05] p-5">
            <p className="whitespace-pre-wrap font-body text-[14.5px] leading-relaxed text-ink">{builder.idea_text}</p>
          </div>
          {builder.launched_at ? (
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-body text-[14px] leading-relaxed text-ink-muted">Ton MVP est lancé : ce projet garde cette idée. Une autre idée ? Ajoute un deuxième projet.</p>
              <Button href="/espace/projets" size="sm" variant="secondary" showArrow={false} className="shrink-0">Ajouter un projet</Button>
            </div>
          ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openMine}
              className="rounded-full border border-ink/12 px-4 py-2 font-body text-[13px] text-ink-muted transition-colors hover:border-accent/40 hover:text-ink"
            >
              Modifier mon idée
            </button>
            <button
              type="button"
              onClick={() => (ideas?.length ? setMode("ai") : findIdeas())}
              className="rounded-full border border-ink/12 px-4 py-2 font-body text-[13px] text-ink-muted transition-colors hover:border-accent/40 hover:text-ink"
            >
              {ideas?.length ? "Revoir mes 3 idées IA" : "Voir 3 idées proposées par l'IA"}
            </button>
          </div>
          )}
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2.5">
            <GoTo href="/espace/bibliotheque/concurrents">Voir qui vend déjà ça</GoTo>
            {!builder.launched_at && <GoTo href="/espace/bibliotheque">Trouver une autre idée</GoTo>}
          </div>
        </div>
      ) : (
        <div>
          <div className="grid grid-cols-2 gap-2 rounded-full border border-ink/10 bg-ink/[0.03] p-1">
            {(
              [
                ["mine", "J'ai mon idée"],
                ["ai", "Propose-moi 3 idées"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => (id === "mine" ? openMine() : ideas?.length ? setMode("ai") : findIdeas())}
                className={cn(
                  "rounded-full px-4 py-2.5 font-body text-[13.5px] font-medium transition-colors",
                  mode === id ? "bg-ink text-canvas" : "text-ink-muted hover:text-ink"
                )}
              >
                {id === "ai" && <Sparkles className="mr-1.5 inline size-3.5" />}
                {label}
              </button>
            ))}
          </div>

          {mode === "mine" && (
            <div className="mt-5">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={5}
                placeholder="Ex : un outil qui aide les coachs sportifs indépendants à programmer les séances de leurs clients et à se faire payer chaque mois..."
                className="w-full rounded-[16px] border border-ink/12 bg-ink/[0.03] p-4 font-body text-[15px] leading-relaxed text-ink outline-none placeholder:text-ink-faint focus:border-accent/60"
              />
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button showArrow={false} size="sm" disabled={!draft.trim()} onClick={() => save(draft, true)}>
                  Enregistrer mon idée
                </Button>
                {builder.idea_text && (
                  <button type="button" onClick={() => setMode("view")} className="font-body text-[13px] text-ink-faint hover:text-ink">
                    Annuler
                  </button>
                )}
              </div>
            </div>
          )}

          {mode === "ai" && (
            <div className="mt-5">
              {loading ? (
                <div className="flex items-center gap-3 rounded-[18px] border border-ink/10 bg-ink/[0.03] p-5">
                  <Loader2 className="size-5 animate-spin text-accent" />
                  <div>
                    <p className="font-body text-[14px] text-ink">Claude analyse ton profil et cherche tes 3 idées...</p>
                    <p className="font-body text-[12.5px] text-ink-faint">Ça prend 20 à 40 secondes. Reste sur la page.</p>
                  </div>
                </div>
              ) : ideas?.length ? (
                <div className="flex flex-col gap-4">
                  {ideas.map((idea, i) => (
                    <IdeaCard
                      key={`${idea.title}-${i}`}
                      idea={idea}
                      index={i}
                      chosen={builder.idea_text === ideaToText(idea)}
                      onChoose={() => save(ideaToText(idea), false)}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => findIdeas(true)}
                    className="flex items-center gap-1.5 self-start font-body text-[12.5px] text-ink-faint hover:text-ink"
                  >
                    <RefreshCw className="size-3.5" /> Aucune ne me parle, propose-m&apos;en 3 autres
                  </button>
                </div>
              ) : note ? (
                <div>
                  <p className="font-body text-[13.5px] text-ink-muted">{note}</p>
                  <div className="mt-4 flex flex-col gap-2.5">
                    {IDEA_SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setDraft(s);
                          setMode("mine");
                        }}
                        className="rounded-[14px] border border-ink/10 bg-ink/[0.02] p-4 text-left font-body text-[14px] text-ink transition-colors hover:border-accent/40"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-[18px] border border-ink/10 bg-ink/[0.03] p-5">
                  <p className="font-body text-[14px] leading-relaxed text-ink-muted">
                    L&apos;IA part de tes réponses au questionnaire (ton temps, ta cible, ce que tu refuses de faire) et te
                    propose 3 idées de SaaS avec leur prix, leur MVP et où trouver les premiers clients.
                  </p>
                  <Button showArrow={false} size="sm" className="mt-4" onClick={() => findIdeas()}>
                    <Sparkles className="-mt-0.5 mr-1.5 inline size-4" /> Trouver mes 3 idées
                  </Button>
                </div>
              )}
            </div>
          )}
          {!loading && (
            <div className="mt-5 border-t border-ink/8 pt-4">
              <p className="font-body text-[13.5px] text-ink-muted">Rien ne te parle ? Pars d&apos;un SaaS qui gagne déjà de l&apos;argent.</p>
              <GoTo href="/espace/bibliotheque" className="mt-1">
                Ouvrir la bibliothèque
              </GoTo>
            </div>
          )}
        </div>
      )}
    </Section>
  );
}

function IdeaCard({
  idea,
  index,
  chosen,
  onChoose,
}: {
  idea: SaasIdea;
  index: number;
  chosen: boolean;
  onChoose: () => void;
}) {
  const [open, setOpen] = useState(index === 0);
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.08 }}
      className={cn(
        "rounded-[20px] border p-5 transition-colors",
        chosen ? "border-success/40 bg-success/[0.05]" : "border-ink/10 bg-ink/[0.025]"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-accent">Idée {index + 1}</p>
          <h3 className="mt-1.5 font-display text-[18px] font-semibold leading-snug text-ink">{idea.title}</h3>
          <p className="mt-1.5 font-body text-[14px] leading-relaxed text-ink-muted">{idea.pitch}</p>
        </div>
        <span className="shrink-0 rounded-full border border-ink/12 px-3 py-1.5 font-display text-[14px] font-semibold text-ink">
          {idea.price_per_month} €<span className="font-body text-[11px] font-normal text-ink-faint">/mois</span>
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <span className="rounded-full bg-ink/[0.05] px-3 py-1 font-body text-[12px] text-ink-muted">🎯 {idea.target}</span>
        <span className="rounded-full bg-ink/[0.05] px-3 py-1 font-body text-[12px] text-ink-muted">⏱ {idea.build_time}</span>
      </div>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="mt-4 flex items-center gap-1 font-body text-[12.5px] text-ink-faint hover:text-ink"
      >
        {open ? "Masquer le détail" : "Voir le détail"}
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Detail title="Le problème">{idea.problem}</Detail>
              <Detail title="Pourquoi toi">{idea.why_you}</Detail>
              <Detail title="Le MVP">
                <ul className="flex flex-col gap-1">
                  {idea.mvp.map((f) => (
                    <li key={f} className="flex gap-2">
                      <span className="text-accent">·</span>
                      {f}
                    </li>
                  ))}
                </ul>
              </Detail>
              <Detail title="Tes 10 premiers clients">{idea.first_customers}</Detail>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-5">
        {chosen ? (
          <span className="inline-flex items-center gap-1.5 font-body text-[13.5px] font-medium text-success">
            <Check className="size-4" strokeWidth={3} /> C&apos;est ton idée
          </span>
        ) : (
          <Button showArrow={false} size="sm" variant="secondary" onClick={onChoose}>
            Je prends celle-ci
          </Button>
        )}
      </div>
    </motion.div>
  );
}

function Detail({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint">{title}</p>
      <div className="mt-1.5 font-body text-[13.5px] leading-relaxed text-ink-muted">{children}</div>
    </div>
  );
}

// ───────────────────────── 02 · Où coder

function CodeSection({ builder, persist }: { builder: BuilderState; persist: Persist }) {
  return (
    <Section
      id="code"
      num="02"
      icon={Code2}
      title="Où coder"
      sub="L'IA qui va construire ton SaaS. Tous tes prompts s'écrivent pour elle."
      done={!!builder.chosen_tool}
    >
      <div data-tour="tools" className="grid gap-3 sm:grid-cols-2">
        {CODE_TOOLS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              track("tool_chosen", { tool: t.id });
              persist({ chosen_tool: t.id });
            }}
            className={cn(
              "relative flex items-start gap-3.5 rounded-[18px] border p-4 pt-8 text-left transition-colors",
              t.id === builder.chosen_tool ? "border-accent/50 bg-accent/[0.07]" : "border-ink/10 hover:border-ink/25"
            )}
          >
            {t.minPlan && (
              <span className="absolute right-3 top-3 rounded-full bg-success/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-success">
                {t.minPlan}
              </span>
            )}
            <ToolMark tool={t} />
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-display text-[15px] font-semibold text-ink">{t.name}</span>
                {t.recommended && (
                  <span className="rounded-full bg-accent/15 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-accent">
                    Conseillé
                  </span>
                )}
              </span>
              <span className="mt-1 block font-body text-[13px] leading-relaxed text-ink-muted">{t.desc}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="mt-3 font-body text-[12px] text-ink-faint">
        Les offres gratuites et les tarifs changent souvent : vérifie l&apos;offre du moment sur le site de l&apos;outil.
      </p>
      {!builder.chosen_tool && (
        <AskCoach question="Quel outil je choisis pour construire mon SaaS, avec mon budget et mon niveau ?" className="mt-3">
          Tu hésites ? Demande au coach
        </AskCoach>
      )}
    </Section>
  );
}

// ───────────────────────── 04 · Lancement

/** Their payments exist: reading their Stripe shows sales, and what stops people from paying. */
function ConnectStripe() {
  return (
    <section className="flex flex-col gap-5 rounded-[26px] border border-[#635BFF]/40 bg-[#635BFF]/[0.09] p-5 sm:flex-row sm:items-center sm:p-8">
      <span className="flex size-14 shrink-0 items-center justify-center rounded-[18px] bg-white"><BrandLogo brand="stripe" className="size-8" /></span>
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-[22px] font-semibold leading-tight text-ink">Ton Stripe est créé ? Connecte-le ici.</h2>
        <p className="mt-1.5 font-body text-[14.5px] leading-relaxed text-ink-muted">Tu vois tes ventes en direct, et on te prévient si quelque chose empêche tes clients de payer. En lecture seule : on ne peut toucher à rien.</p>
      </div>
      <Button href="/espace/revenus#connecter-stripe" className="shrink-0">Connecter mon Stripe</Button>
    </section>
  );
}

function LaunchSection({ builder, persist }: { builder: BuilderState; persist: Persist }) {
  const [confirm, setConfirm] = useState(false);
  function launch() {
    track("mvp_launched");
    setConfirm(false);
    void persist({ mvp_launched: true }).then(() => window.dispatchEvent(new Event(LAUNCHED_EVENT)));
  }
  return (
    <Section
      id="lancement"
      num="04"
      icon={Rocket}
      title="C'est en ligne ?"
      sub="Dès qu'un inconnu peut s'inscrire et payer, déclare ton lancement : on passe aux premiers clients."
      done={builder.mvp_launched}
    >
      {builder.mvp_launched ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-[20px] border border-success/30 bg-success/[0.07] p-5"
        >
          <p className="flex items-center gap-2 font-display text-[17px] font-semibold text-success">
            <PartyPopper className="size-5" /> Ton MVP est lancé. Bravo !
          </p>
          <p className="mt-1.5 font-body text-[14px] text-ink-muted">
            Maintenant, place aux premiers clients et au suivi de tes revenus.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button href="/espace/marketing" size="sm">
              Trouver mes premiers clients
            </Button>
            <Button href="/espace/revenus" size="sm" variant="secondary" showArrow={false}>
              Suivre mes revenus
            </Button>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2.5">
            <GoTo href="/espace/site">Mettre le lien de mon site</GoTo>
            <GoTo href="/espace/bibliotheque/videos">Voir les vidéos à faire</GoTo>
            <GoTo href="/espace/visiteurs">Suivre mes visiteurs</GoTo>
            <GoTo href="/espace/projets">Lancer un deuxième SaaS</GoTo>
          </div>
          {!builder.launched_at && (
            <button type="button" onClick={() => persist({ mvp_launched: false })} className="mt-4 font-body text-[12px] text-ink-faint hover:text-ink">
              Finalement, pas encore lancé
            </button>
          )}
        </motion.div>
      ) : (
        <div>
          {confirm ? (
            <div className="rounded-[20px] border border-accent/30 bg-accent/[0.07] p-5">
              <p className="font-display text-[19px] font-semibold text-ink">Ton SaaS est bien en ligne ?</p>
              <p className="mt-1.5 font-body text-[14.5px] leading-relaxed text-ink-muted">
                Une fois lancé, ce projet garde son idée : tu ne pourras plus en changer. Pour un autre SaaS, il faudra ajouter un deuxième projet (à partir de {PROJECT_OFFERS[0].price} par mois).
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button size="sm" showArrow={false} onClick={launch}>Oui, il est lancé</Button>
                <button type="button" onClick={() => setConfirm(false)} className="h-10 px-3 font-body text-[14px] text-ink-muted hover:text-ink">Pas encore</button>
              </div>
            </div>
          ) : (
            <Button showArrow={false} onClick={() => setConfirm(true)} className="w-full">
              <Rocket className="-mt-0.5 mr-1.5 inline size-4" />
              J&apos;ai lancé mon MVP
            </Button>
          )}
        </div>
      )}
    </Section>
  );
}
