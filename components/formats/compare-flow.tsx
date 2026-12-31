"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, RotateCcw, Upload, X } from "lucide-react";
import { analyzeVideo } from "@/lib/formats/analyze-video";
import { track } from "@/lib/analytics/track";
import { fmtTime, type CompareResult, type Frame } from "@/lib/formats/types";
import type { Attempt, FormatView } from "./format-detail";
import { AskCoach, GoTo } from "@/components/espace/shortcuts";

type Phase = "pick" | "analyzing" | "result";

const STEPS = [
  "Lecture de ta vidéo",
  "Détection des coupes",
  "Lecture du hook",
  "Comparaison de la structure",
  "Texte à l'écran et appel à l'action",
  "Calcul de ton score",
];

// Full-screen compare: pick a video → both videos side by side while they're
// compared → fidelity score, what to fix and when → try again.
export function CompareFlow({
  format,
  previousScore,
  onClose,
  onResult,
}: {
  format: FormatView;
  previousScore: number | null;
  onClose: () => void;
  onResult: (a: Attempt) => void;
}) {
  const [phase, setPhase] = useState<Phase>("pick");
  const [mineUrl, setMineUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [cuts, setCuts] = useState<number[] | null>(null);
  const [duration, setDuration] = useState(0);
  const [result, setResult] = useState<CompareResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [baseline, setBaseline] = useState(previousScore);
  const input = useRef<HTMLInputElement>(null);
  const mineVideo = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);
  useEffect(() => () => void (mineUrl && URL.revokeObjectURL(mineUrl)), [mineUrl]);

  async function start(file: File) {
    if (!file.type.startsWith("video/")) {
      setError("Choisis un fichier vidéo (MP4 ou MOV).");
      return;
    }
    setError(null);
    setResult(null);
    setFrames([]);
    setCuts(null);
    setProgress(0);
    const url = URL.createObjectURL(file);
    setMineUrl(url);
    setPhase("analyzing");
    track("format_compare_started", { format: format.id });

    try {
      const analysis = await analyzeVideo(url, (p, frame) => {
        setProgress(Math.round(p * 55));
        if (frame) setFrames((f) => [...f, frame]);
      });
      setCuts(analysis.fingerprint.cuts);
      setDuration(analysis.fingerprint.duration);

      // While Claude reads the video, keep the bar moving towards 95 %.
      let fake = 55;
      const timer = setInterval(() => {
        fake += (95 - fake) * 0.06;
        setProgress(Math.round(fake));
      }, 400);
      const res = await fetch(`/api/formats/${format.id}/compare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(analysis),
      }).finally(() => clearInterval(timer));
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.result) throw new Error(data?.error || "L'analyse a échoué, réessaie.");

      setProgress(100);
      await new Promise((r) => setTimeout(r, 500));
      const r = data.result as CompareResult;
      setResult(r);
      setPhase("result");
      onResult({ id: data.attempt?.id ?? String(Date.now()), score: r.score, createdAt: new Date().toISOString(), result: r });
      track("format_compare_done", { format: format.id, score: r.score });
    } catch (e) {
      setError(e instanceof Error ? e.message : "L'analyse a échoué, réessaie.");
      setPhase("pick");
    }
  }

  function retry() {
    if (result) setBaseline(result.score);
    setPhase("pick");
    setTimeout(() => input.current?.click(), 50);
  }

  function seekMine(t: number) {
    const v = mineVideo.current;
    if (!v) return;
    v.currentTime = t;
    void v.play().catch(() => undefined);
  }

  const stepIndex = Math.min(STEPS.length - 1, Math.floor((progress / 100) * STEPS.length));

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-canvas/95 backdrop-blur-md">
      <div className="mx-auto flex min-h-full max-w-[980px] flex-col px-4 py-5 sm:px-8 sm:py-8">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">Comparer · {format.title}</p>
          <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-full border border-ink/15 p-2 text-ink-muted hover:text-ink">
            <X className="size-5" />
          </button>
        </div>

        <input
          ref={input}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void start(f);
          }}
        />

        {phase === "pick" && (
          <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
            <h2 className="font-display text-[26px] font-semibold text-ink sm:text-[32px]">Mets ta vidéo.</h2>
            <p className="mt-2 max-w-md font-body text-[15px] text-ink-muted">
              On compare la façon dont elle est construite (hook, enchaînement, texte, rythme, appel à l&apos;action), pas son sujet. Elle reste sur ton téléphone : seules quelques images sont analysées.
            </p>
            {baseline != null && (
              <p className="mt-3 font-body text-[14px] text-ink">
                Score à battre : <b className="text-accent-light">{baseline} %</b>
              </p>
            )}
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="mt-7 flex h-[56px] items-center gap-2.5 rounded-pill bg-accent px-8 font-body text-[16px] font-semibold text-white transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              <Upload className="size-5" /> Choisir ma vidéo
            </button>
            {error && <p className="mt-4 max-w-md font-body text-[14px] text-red-400">{error}</p>}
            <GoTo href="/espace/bibliotheque/videos" className="mt-6">
              Pas encore de vidéo ? Vois laquelle faire
            </GoTo>
          </div>
        )}

        {phase === "analyzing" && (
          <div className="flex flex-1 flex-col items-center py-6">
            <div className="grid w-full max-w-[640px] grid-cols-2 gap-3 sm:gap-6">
              <VideoPanel label="Le format" src={format.videoUrl} poster={format.posterUrl} />
              <VideoPanel label="Ta vidéo" src={mineUrl} />
            </div>

            {/* The two timelines lining up as the cuts are found. */}
            <div className="mt-5 w-full max-w-[640px] space-y-2">
              <Timeline label="Format" cuts={format.fingerprint.cuts} duration={format.fingerprint.duration} hook={format.breakdown.hook.end} />
              <Timeline label="Toi" cuts={cuts ?? []} duration={duration || format.fingerprint.duration} pending={!cuts} progress={Math.min(1, progress / 55)} />
            </div>

            {/* Frames flowing in as they're read. */}
            <div className="mt-4 flex h-[72px] w-full max-w-[640px] gap-1.5 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
              {frames.slice(-14).map((f) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={f.t} src={f.dataUrl} alt="" className="h-full w-auto shrink-0 animate-[sf-frame-in_400ms_ease-out] rounded-[6px] object-cover" />
              ))}
            </div>

            <div className="mt-6 w-full max-w-[640px]">
              <div className="flex items-baseline justify-between font-body text-[14px]">
                <span className="text-ink">{STEPS[stepIndex]}…</span>
                <span className="font-mono text-accent-light">{progress} %</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink/10">
                <div className="h-full rounded-full bg-gradient-to-r from-accent-deep via-accent to-accent-light transition-[width] duration-300" style={{ width: `${progress}%` }} />
              </div>
              <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
                {STEPS.map((s, i) => (
                  <li key={s} className={`flex items-center gap-1.5 font-body text-[12px] ${i < stepIndex ? "text-ink-muted" : i === stepIndex ? "text-ink" : "text-ink-faint"}`}>
                    {i < stepIndex ? <Check className="size-3.5 text-accent" /> : <span className={`size-1.5 rounded-full ${i === stepIndex ? "animate-pulse bg-accent" : "bg-ink/20"}`} />}
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {phase === "result" && result && (
          <div className="grid gap-6 py-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-10">
            <div className="flex flex-col items-center">
              <ScoreRing score={result.score} />
              {baseline != null && (
                <p className={`mt-2 font-body text-[15px] font-semibold ${result.score > baseline ? "text-emerald-400" : result.score < baseline ? "text-red-400" : "text-ink-muted"}`}>
                  {result.score > baseline ? `+${result.score - baseline} pts` : result.score < baseline ? `${result.score - baseline} pts` : "Même score"} vs ton essai précédent
                </p>
              )}
              <p className="mt-1 text-center font-body text-[13px] text-ink-muted">de fidélité à la construction du format</p>
              {mineUrl && (
                <video ref={mineVideo} src={mineUrl} controls playsInline className="mt-5 aspect-[9/16] w-full max-w-[220px] rounded-[16px] bg-black object-contain" />
              )}
              <button
                type="button"
                onClick={retry}
                className="mt-5 flex h-[50px] w-full max-w-[260px] items-center justify-center gap-2 rounded-pill bg-accent font-body text-[15px] font-semibold text-white transition-transform hover:scale-[1.02]"
              >
                <RotateCcw className="size-4" /> Remettre une nouvelle vidéo
              </button>
            </div>

            <div className="min-w-0">
              <h3 className="font-display text-[20px] font-semibold text-ink">Ce qu&apos;il faut changer</h3>
              {result.fixes.length === 0 ? (
                <p className="mt-3 font-body text-[15px] text-ink-muted">Rien de majeur : ta vidéo suit le format.</p>
              ) : (
                <ol className="mt-3 flex flex-col gap-2.5">
                  {result.fixes.map((f, i) => (
                    <li key={i} className="rounded-[16px] border border-ink/10 bg-raised p-4">
                      <button
                        type="button"
                        onClick={() => seekMine(f.at)}
                        className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 font-mono text-[12px] text-accent-light hover:bg-accent/25"
                      >
                        À {fmtTime(f.at)} <ArrowUpRight className="size-3" />
                      </button>
                      <p className="mt-2 font-body text-[15px] font-semibold leading-snug text-ink">{f.issue}</p>
                      <p className="mt-1 font-body text-[14px] leading-relaxed text-ink-muted">{f.change}</p>
                    </li>
                  ))}
                </ol>
              )}

              {result.fixes.length > 0 && (
                <AskCoach
                  question={`J'ai refait le format « ${format.title} ». On me dit de corriger : ${result.fixes.slice(0, 3).map((f) => f.issue).join(" ; ")}. Montre-moi comment faire, pas à pas.`.slice(0, 600)}
                  className="mt-4"
                >
                  Je ne sais pas corriger ça
                </AskCoach>
              )}
              <h3 className="mt-7 font-display text-[18px] font-semibold text-ink">Le détail</h3>
              <ul className="mt-3 flex flex-col gap-3">
                {result.parts.map((p) => (
                  <li key={p.key}>
                    <div className="flex items-baseline justify-between font-body text-[14px]">
                      <span className="text-ink">{p.label}</span>
                      <span className="font-mono text-ink-muted">{p.score} %</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/10">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${p.score}%` }} />
                    </div>
                    <p className="mt-1 font-body text-[12px] leading-relaxed text-ink-faint">{p.note}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
      <style>{`
        @keyframes sf-frame-in { from { opacity: 0; transform: translateX(24px) scale(.9); } to { opacity: 1; transform: none; } }
        @keyframes sf-scan { 0% { top: 0%; } 50% { top: 100%; } 100% { top: 0%; } }
      `}</style>
    </div>
  );
}

function VideoPanel({ label, src, poster }: { label: string; src: string | null; poster?: string | null }) {
  return (
    <div className="relative aspect-[9/16] overflow-hidden rounded-[18px] border border-accent/30 bg-black shadow-[0_0_40px_-12px_rgba(74,116,201,0.7)]">
      {src ? (
        <video src={src} autoPlay muted loop playsInline className="size-full object-cover" />
      ) : poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt="" className="size-full animate-pulse object-cover [animation-duration:2.6s]" />
      ) : null}
      {/* Scanning line + grid: the "being analysed" look. */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(74,116,201,0.10)_1px,transparent_1px),linear-gradient(90deg,rgba(74,116,201,0.10)_1px,transparent_1px)] bg-[size:24px_24px]" />
      <div className="pointer-events-none absolute inset-x-0 h-16 -translate-y-1/2 animate-[sf-scan_2.6s_ease-in-out_infinite] bg-gradient-to-b from-transparent via-accent-light/45 to-transparent">
        <div className="absolute inset-x-0 top-1/2 h-[2px] bg-accent-light shadow-[0_0_12px_2px_rgba(143,171,230,0.9)]" />
      </div>
      <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white">{label}</span>
    </div>
  );
}

function Timeline({
  label,
  cuts,
  duration,
  hook,
  pending,
  progress = 1,
}: {
  label: string;
  cuts: number[];
  duration: number;
  hook?: number;
  pending?: boolean;
  progress?: number;
}) {
  return (
    <div className="grid grid-cols-[52px_minmax(0,1fr)] items-center gap-2">
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">{label}</span>
      <div className="relative h-6 overflow-hidden rounded-[6px] bg-ink/[0.07]">
        {hook != null && <div className="absolute inset-y-0 left-0 bg-accent/20" style={{ width: `${(hook / duration) * 100}%` }} />}
        {pending && <div className="absolute inset-y-0 left-0 bg-accent/15 transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />}
        {cuts.map((c, i) => (
          <span
            key={i}
            className="absolute top-1 h-4 w-[3px] -translate-x-1/2 animate-[sf-frame-in_300ms_ease-out] rounded-full bg-accent-light"
            style={{ left: `${(c / duration) * 100}%` }}
          />
        ))}
      </div>
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 1400);
      setShown(Math.round(score * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [score]);
  const r = 70;
  const c = 2 * Math.PI * r;
  const color = score >= 75 ? "#34d399" : score >= 50 ? "#4a74c9" : "#f87171";
  return (
    <div className="relative size-[180px]">
      <svg viewBox="0 0 180 180" className="size-full -rotate-90">
        <circle cx="90" cy="90" r={r} fill="none" stroke="currentColor" strokeWidth="12" className="text-ink/10" />
        <circle cx="90" cy="90" r={r} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - shown / 100)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[48px] font-semibold leading-none text-ink">{shown}%</span>
        <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint">fidélité</span>
      </div>
    </div>
  );
}
