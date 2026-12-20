"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Clapperboard, Layers, RotateCcw, Sparkles, X } from "lucide-react";
import { CODE_TOOLS } from "@/lib/espace/content";
import { TOUR_EVENTS, TOUR_STORAGE_KEY, tourSteps, type TourMode, type TourStep } from "@/lib/espace/tour";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/track";

// Cinema mode: the screen goes dark, a spotlight lights up the element being
// shown, and a caption explains it. The lit area stays clickable. Mounted in
// the espace shell so it survives tab changes; progress is kept per device.

type Saved = { seen?: boolean; mode?: TourMode; step?: number; tool?: string };

function load(): Saved {
  try {
    return JSON.parse(localStorage.getItem(TOUR_STORAGE_KEY) || "{}") as Saved;
  } catch {
    return {};
  }
}

function save(value: Saved) {
  try {
    localStorage.setItem(TOUR_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Private mode: the tour still works, it just won't resume after a reload.
  }
}

type Rect = { top: number; left: number; width: number; height: number };

const PAD = 10;
const TOP_BAR = 48;
const TARGET_TIMEOUT_MS = 4000;
/** Room kept under the spotlight for the caption, updated from its real height. */
let captionSpace = 340;

export function openCinemaTour() {
  window.dispatchEvent(new Event(TOUR_EVENTS.open));
}

export function CinemaTour() {
  const pathname = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [mode, setMode] = useState<TourMode | null>(null);
  const [index, setIndex] = useState(0);
  const [tool, setTool] = useState<string | null>(null);

  // Resume a tour in progress, or offer it on the first visit.
  useEffect(() => {
    const saved = load();
    if (saved.mode && typeof saved.step === "number") {
      const { mode: m, step: i, tool: t } = saved;
      const id = window.setTimeout(() => {
        setMode(m);
        setIndex(i);
        setTool(t ?? null);
      }, 0);
      return () => window.clearTimeout(id);
    }
    if (!saved.seen && pathname === "/espace") {
      const id = window.setTimeout(() => setMenu(true), 900);
      return () => window.clearTimeout(id);
    }
    // First mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const open = () => setMenu(true);
    window.addEventListener(TOUR_EVENTS.open, open);
    return () => window.removeEventListener(TOUR_EVENTS.open, open);
  }, []);

  const steps = mode ? tourSteps(mode) : [];
  const step = steps[index] as TourStep | undefined;

  const start = useCallback((m: TourMode) => {
    track("tour_started", { mode: m });
    setMenu(false);
    setMode(m);
    setIndex(0);
    save({ seen: true, mode: m, step: 0 });
  }, []);

  const stop = useCallback(
    (reason: "done" | "skipped") => {
      track(reason === "done" ? "tour_finished" : "tour_skipped", { mode, step: step?.id ?? null });
      setMode(null);
      setMenu(false);
      save({ seen: true });
      if (reason === "done" && mode === "full") {
        router.push("/espace");
        window.setTimeout(() => document.getElementById("code")?.scrollIntoView({ behavior: "smooth", block: "start" }), 600);
      }
    },
    [mode, router, step?.id]
  );

  const go = useCallback(
    (next: number) => {
      if (!mode) return;
      if (next >= steps.length) return stop("done");
      const target = Math.max(0, next);
      setIndex(target);
      save({ seen: true, mode, step: target, tool: tool ?? undefined });
    },
    [mode, steps.length, stop, tool]
  );

  // Go to the step's page, and load the next one in advance so it opens instantly.
  useEffect(() => {
    if (step && !step.anywhere && pathname !== step.path) router.push(step.path);
  }, [step, pathname, router]);
  const nextPath = steps[index + 1]?.path;
  useEffect(() => {
    if (nextPath) router.prefetch(nextPath);
  }, [nextPath, router]);

  useEffect(() => {
    if (step) track("tour_step", { mode, step: step.id, index });
  }, [step, mode, index]);

  // Start the prompt generation as the step opens, then let the tour move on.
  useEffect(() => {
    if (step?.kind !== "generate" || pathname !== step.path) return;
    const id = window.setTimeout(() => window.dispatchEvent(new Event(TOUR_EVENTS.generatePrompt)), 700);
    return () => window.clearTimeout(id);
  }, [step, pathname]);

  // Esc closes, arrows navigate.
  useEffect(() => {
    if (!mode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") stop("skipped");
      else if (e.key === "ArrowRight" && step?.kind !== "pick-tool") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, step, index, go, stop]);

  const onPage = !!step && (!!step.anywhere || pathname === step.path);
  const rect = useSpotlight(onPage ? `${step.path}|${step.id}` : null, onPage ? step.target : undefined);

  // Hold the caption until its spotlight is in place (no centered card that
  // jumps a second later); give up after a short wait if the target is missing.
  const [waited, setWaited] = useState<string | null>(null);
  const stepKey = step ? `${mode}|${index}` : null;
  useEffect(() => {
    if (!stepKey) return;
    const id = window.setTimeout(() => setWaited(stepKey), 1600);
    return () => window.clearTimeout(id);
  }, [stepKey]);
  const ready = !!step && onPage && (!step.target || !!rect || waited === stepKey);

  function chooseTool(id: string) {
    setTool(id);
    track("tour_tool_chosen", { tool: id });
    window.dispatchEvent(new CustomEvent(TOUR_EVENTS.chooseTool, { detail: id }));
    if (mode) save({ seen: true, mode, step: index, tool: id });
    window.setTimeout(() => go(index + 1), 350);
  }

  const toolName = CODE_TOOLS.find((t) => t.id === tool)?.name ?? "ton outil";
  const fill = (text: string) => text.replaceAll("{tool}", toolName);

  return (
    <>
      <AnimatePresence>{menu && !mode && <StartMenu onStart={start} onClose={() => (setMenu(false), save({ seen: true }))} />}</AnimatePresence>

      <AnimatePresence>
        {mode && step && (
          <motion.div
            key="tour"
            className="fixed inset-0 z-[140]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <Spotlight rect={rect} />

            {/* Letterbox bar: chapter, progress, exit. */}
            <div className="pointer-events-auto absolute inset-x-0 top-0 z-10 flex h-12 items-center gap-3 bg-black px-4">
              <Clapperboard className="size-4 shrink-0 text-accent" />
              <p className="min-w-0 flex-1 truncate font-mono text-[10.5px] uppercase tracking-[0.2em] text-ink-muted">
                {step.chapter} <span className="text-ink-faint">· {index + 1}/{steps.length}</span>
              </p>
              <button
                type="button"
                onClick={() => stop("skipped")}
                className="flex items-center gap-1 rounded-full px-2 py-1 font-body text-[12px] text-ink-faint transition-colors hover:text-ink"
              >
                Passer <X className="size-3.5" />
              </button>
              <span className="absolute inset-x-0 bottom-0 h-[2px] bg-ink/10">
                <motion.span
                  className="block h-full bg-accent shadow-[0_0_10px_var(--color-accent)]"
                  animate={{ width: `${((index + 1) / steps.length) * 100}%` }}
                  transition={{ duration: 0.5 }}
                />
              </span>
            </div>

            {ready && (
              <Caption
                step={step}
                rect={rect}
                index={index}
                total={steps.length}
                fill={fill}
                tool={tool}
                onTool={chooseTool}
                onPrev={() => go(index - 1)}
                onNext={() => go(index + 1)}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// ───────────────────────── Spotlight

/** Follows the step's target on screen; null while it isn't there (centered card). */
function useSpotlight(key: string | null, target: string | undefined): Rect | null {
  // Tagged with its step, so a new step never shows the previous spotlight.
  const [state, setState] = useState<{ key: string; rect: Rect | null } | null>(null);
  const last = useRef<Rect | null>(null);

  useEffect(() => {
    last.current = null;
    if (!key || !target) return;
    // First selector that matches wins, in the order written (not document order).
    const selectors = target.split(",").map((part) => part.trim());
    const started = performance.now();
    let scrolled = false;
    let frame = 0;

    const loop = () => {
      const el = selectors.map((sel) => document.querySelector<HTMLElement>(sel)).find(Boolean) ?? null;
      if (el) {
        const vh = window.innerHeight;
        if (!scrolled) {
          scrolled = true;
          const r = el.getBoundingClientRect();
          // Small targets centered; tall ones from their top, under the bar.
          const offset = r.height > vh * 0.5 ? TOP_BAR + 24 : Math.max(TOP_BAR + 24, vh * 0.38 - r.height / 2);
          window.scrollTo({ top: window.scrollY + r.top - offset, behavior: "smooth" });
        }
        const r = el.getBoundingClientRect();
        const top = Math.max(TOP_BAR + 8, r.top - PAD);
        // Leave room for the caption under the spotlight, unless it goes above.
        const low = r.height < vh * 0.5 && r.top + r.height / 2 > vh * 0.55;
        const bottom = Math.min(r.bottom + PAD, low ? vh - 8 : Math.max(top + 120, vh - captionSpace));
        const next =
          bottom - top < 24
            ? null
            : { top, left: Math.max(8, r.left - PAD), width: Math.min(window.innerWidth - 16, r.width + PAD * 2), height: bottom - top };
        const prev = last.current;
        const changed =
          !prev !== !next ||
          (prev && next && (Math.abs(prev.top - next.top) > 0.5 || Math.abs(prev.left - next.left) > 0.5 || Math.abs(prev.height - next.height) > 0.5 || Math.abs(prev.width - next.width) > 0.5));
        if (changed) {
          last.current = next;
          setState({ key, rect: next });
        }
      } else if (performance.now() - started > TARGET_TIMEOUT_MS) {
        return; // Not on this page (locked plan, missing data): centered card.
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [key, target]);

  return state && state.key === key ? state.rect : null;
}

function Spotlight({ rect }: { rect: Rect | null }) {
  const dim = "absolute bg-transparent";
  if (!rect) return <div className="absolute inset-0 bg-black/85 backdrop-blur-[2px]" />;
  const { top, left, width, height } = rect;
  return (
    <>
      {/* The dark veil is the hole's shadow; four transparent panes catch clicks around it. */}
      <div
        className="pointer-events-none absolute rounded-[20px] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          top,
          left,
          width,
          height,
          boxShadow: "0 0 0 200vmax rgba(2,3,6,0.84), 0 0 0 2px var(--color-accent), 0 0 40px 6px rgba(51,244,239,0.35)",
        }}
      />
      <div className={dim} style={{ top: 0, left: 0, right: 0, height: top }} />
      <div className={dim} style={{ top: top + height, left: 0, right: 0, bottom: 0 }} />
      <div className={dim} style={{ top, left: 0, width: left, height }} />
      <div className={dim} style={{ top, left: left + width, right: 0, height }} />
    </>
  );
}

// ───────────────────────── Caption

function Caption({
  step,
  rect,
  index,
  total,
  fill,
  tool,
  onTool,
  onPrev,
  onNext,
}: {
  step: TourStep;
  rect: Rect | null;
  index: number;
  total: number;
  fill: (text: string) => string;
  tool: string | null;
  onTool: (id: string) => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  // Under the spotlight when it sits high, above it otherwise, centered with none.
  const vh = typeof window === "undefined" ? 800 : window.innerHeight;
  const place = !rect ? "center" : rect.top + rect.height / 2 > vh * 0.55 ? "top" : "bottom";
  const last = index === total - 1;
  const measure = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (el.offsetHeight > 0) captionSpace = el.offsetHeight + 28;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 flex px-3 sm:px-6",
        place === "center" && "inset-y-0 items-center justify-center pt-12",
        place === "bottom" && "bottom-0 justify-center pb-[max(env(safe-area-inset-bottom),0.75rem)] sm:pb-8",
        place === "top" && "top-12 justify-center pt-3"
      )}
    >
      <AnimatePresence mode="wait">
        <motion.div
          ref={measure}
          key={step.id}
          initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto w-full max-w-[460px] rounded-[24px] border border-ink/12 bg-canvas-raised/95 p-5 shadow-[0_30px_80px_rgba(0,0,0,0.6)] backdrop-blur-xl sm:p-6"
          role="dialog"
          aria-live="polite"
        >
          <p className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-accent">{step.chapter}</p>
          <h2 className="mt-2 font-display text-[21px] font-semibold leading-tight text-ink sm:text-[24px]">{fill(step.title)}</h2>
          <p className="mt-2 font-body text-[14.5px] leading-relaxed text-ink-muted">{fill(step.body)}</p>

          {step.list && (
            <ol className="mt-3 flex flex-col gap-1.5">
              {step.list.map((line, i) => (
                <li key={line} className="flex items-start gap-2.5 font-body text-[14px] text-ink">
                  <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-accent/15 font-mono text-[10.5px] text-accent">
                    {i + 1}
                  </span>
                  {fill(line)}
                </li>
              ))}
            </ol>
          )}

          {step.kind === "pick-tool" && (
            <div className="mt-4 grid max-h-[42vh] grid-cols-1 gap-2 overflow-y-auto">
              {CODE_TOOLS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onTool(t.id)}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-[14px] border px-4 py-3 text-left transition-colors",
                    t.id === tool ? "border-accent/60 bg-accent/10" : "border-ink/12 hover:border-accent/40"
                  )}
                >
                  <span className="min-w-0">
                    <span className="block font-display text-[15px] font-semibold text-ink">{t.name}</span>
                    {t.minPlan && <span className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-success">{t.minPlan}</span>}
                  </span>
                  {t.recommended ? (
                    <span className="rounded-full bg-accent/15 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-accent">
                      Conseillé
                    </span>
                  ) : t.id === tool ? (
                    <Check className="size-4 text-accent" />
                  ) : null}
                </button>
              ))}
            </div>
          )}

          {step.kind === "generate" && (
            <p className="mt-3 flex items-center gap-2 font-body text-[12.5px] text-accent">
              <Sparkles className="size-3.5 animate-pulse" /> Génération lancée
            </p>
          )}

          {step.kind === "reset" && <ResetChecklist />}

          <div className="mt-5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onPrev}
              disabled={index === 0}
              className="flex items-center gap-1.5 font-body text-[13px] text-ink-faint transition-colors hover:text-ink disabled:invisible"
            >
              <ArrowLeft className="size-4" /> Retour
            </button>
            {step.kind === "pick-tool" ? (
              <button type="button" onClick={onNext} className="font-body text-[13px] text-ink-faint underline-offset-2 hover:text-ink hover:underline">
                Je choisirai plus tard
              </button>
            ) : (
              <button
                type="button"
                onClick={onNext}
                className="flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 font-display text-[14px] font-semibold text-canvas shadow-[0_0_24px_rgba(51,244,239,0.35)] transition-transform active:scale-95"
              >
                {last ? step.finish ?? "Terminer" : "Suivant"} {!last && <ArrowRight className="size-4" />}
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function ResetChecklist() {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={done}
      onClick={() => {
        window.dispatchEvent(new Event(TOUR_EVENTS.resetChecklist));
        track("tour_checklist_reset");
        setDone(true);
      }}
      className="mt-4 flex items-center gap-2 rounded-full border border-ink/15 px-4 py-2 font-body text-[13px] text-ink transition-colors hover:border-accent/50 disabled:border-success/40 disabled:text-success"
    >
      {done ? <Check className="size-4" /> : <RotateCcw className="size-4" />}
      {done ? "Checklist remise à zéro" : "Remettre ma checklist à zéro"}
    </button>
  );
}

// ───────────────────────── Start menu

function StartMenu({ onStart, onClose }: { onStart: (mode: TourMode) => void; onClose: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Tuto de l'espace"
        initial={{ y: 20, scale: 0.97, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="w-full max-w-[460px] rounded-[26px] border border-ink/12 bg-canvas-raised p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-accent">Tuto</p>
            <h2 className="mt-2 font-display text-[24px] font-semibold leading-tight text-ink">On fait le tour ensemble ?</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="flex size-9 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink-muted hover:text-ink">
            <X className="size-4" />
          </button>
        </div>
        <div className="mt-5 flex flex-col gap-3">
          <MenuChoice
            icon={Clapperboard}
            title="Le tuto complet"
            sub="Environ 10 min. Tu repars avec ton prompt prêt à coller."
            onClick={() => onStart("full")}
            primary
          />
          <MenuChoice
            icon={Layers}
            title="Je lance un nouveau SaaS"
            sub="Tu connais déjà l'espace : l'étape par étape pour un deuxième projet."
            onClick={() => onStart("second")}
          />
        </div>
        <button type="button" onClick={onClose} className="mt-4 w-full text-center font-body text-[13px] text-ink-faint hover:text-ink">
          Plus tard (bouton « Tuto » en haut)
        </button>
      </motion.div>
    </motion.div>
  );
}

function MenuChoice({
  icon: Icon,
  title,
  sub,
  onClick,
  primary,
}: {
  icon: typeof Clapperboard;
  title: string;
  sub: string;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-start gap-3.5 rounded-[18px] border p-4 text-left transition-colors",
        primary ? "border-accent/45 bg-accent/[0.07] hover:bg-accent/[0.11]" : "border-ink/12 hover:border-ink/25"
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-accent/30 bg-accent/10 text-accent">
        <Icon className="size-[18px]" />
      </span>
      <span>
        <span className="block font-display text-[16px] font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block font-body text-[13px] leading-relaxed text-ink-muted">{sub}</span>
      </span>
    </button>
  );
}
