"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, GitCompareArrows, Megaphone, Scissors, Type, Zap } from "lucide-react";
import { track } from "@/lib/analytics/track";
import { fmtTime, type Breakdown, type CompareResult, type Fingerprint } from "@/lib/formats/types";
import { GoTo } from "@/components/espace/shortcuts";
import { CompareFlow } from "./compare-flow";

export type FormatView = {
  id: string;
  title: string;
  niche: string | null;
  platform: string;
  duration: number;
  breakdown: Breakdown;
  fingerprint: Fingerprint;
  videoUrl: string | null;
  posterUrl: string | null;
  /** The platform's player when the format links to the original post. */
  embedUrl: string | null;
  /** The library page with the other videos of the same niche. */
  nicheHref: string;
};

export type Attempt = { id: string; score: number; createdAt: string; result: CompareResult };

export function FormatDetail({ format, attempts: initial }: { format: FormatView; attempts: Attempt[] }) {
  const video = useRef<HTMLVideoElement>(null);
  const player = useRef<HTMLIFrameElement>(null);
  const [attempts, setAttempts] = useState(initial);
  const [comparing, setComparing] = useState(false);
  const b = format.breakdown;
  const best = attempts.reduce((m, a) => Math.max(m, a.score), 0);
  const last = attempts[attempts.length - 1];

  function seek(t: number) {
    // TikTok's player takes orders by message; the video plays from that second.
    for (const [type, value] of [["seekTo", t], ["play", undefined]] as const) {
      player.current?.contentWindow?.postMessage({ type, value, "x-tiktok-player": true }, "https://www.tiktok.com");
    }
    const v = video.current;
    if (!v) return;
    v.currentTime = t;
    void v.play().catch(() => undefined);
  }

  function openCompare() {
    track("format_compare_opened", { format: format.id });
    setComparing(true);
  }

  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-10 pt-2 sm:px-8 sm:py-8 lg:px-12 lg:py-10">
      <Link href="/espace/formats" className="inline-flex items-center gap-1.5 font-body text-[13px] text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Formats viraux
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-10">
        {/* Video + Compare, side by side on a computer, stacked on a phone. */}
        <div className="lg:sticky lg:top-6 lg:h-fit">
          <div className="relative mx-auto aspect-[9/16] w-full max-w-[340px] overflow-hidden rounded-[22px] border border-ink/10 bg-black">
            {format.embedUrl ? (
              <iframe
                ref={player}
                src={format.embedUrl}
                title={format.title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                className="size-full border-0"
              />
            ) : format.videoUrl ? (
              <video ref={video} src={format.videoUrl} controls playsInline loop className="size-full object-contain" />
            ) : (
              <p className="p-6 text-center font-body text-[13px] text-white/70">Vidéo indisponible pour le moment.</p>
            )}
          </div>
          {/* The main action: big, glowing, with what you get. */}
          <button
            type="button"
            onClick={openCompare}
            className="group relative mx-auto mt-4 flex w-full max-w-[340px] items-center gap-3 overflow-hidden rounded-[20px] bg-gradient-to-r from-accent-deep via-accent to-accent-light px-5 py-4 text-left text-white shadow-[0_0_0_1px_rgba(143,171,230,0.5),0_18px_50px_-12px_rgba(74,116,201,0.95)] transition-transform hover:scale-[1.03] active:scale-[0.98]"
          >
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent [animation:sf-shine_2.8s_ease-in-out_infinite]" />
            <span className="relative flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-white/20">
              <GitCompareArrows className="size-6" />
            </span>
            <span className="relative min-w-0">
              <span className="block font-display text-[18px] font-semibold leading-tight">
                {attempts.length ? "Comparer une nouvelle version" : "Comparer ma vidéo"}
              </span>
              <span className="mt-0.5 block font-body text-[12.5px] text-white/85">Ton score de fidélité + quoi corriger, à la seconde</span>
            </span>
            <style>{`@keyframes sf-shine { 0%, 55% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }`}</style>
          </button>
          {attempts.length > 0 && (
            <div className="mx-auto mt-3 max-w-[340px] rounded-[16px] border border-ink/10 bg-raised p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint">Tes essais</p>
              <div className="mt-3 flex h-16 items-end gap-1.5">
                {attempts.slice(-10).map((a) => (
                  <div key={a.id} className="flex flex-1 flex-col items-center gap-1">
                    <div className="w-full rounded-t-[4px] bg-accent/70" style={{ height: `${Math.max(6, a.score * 0.56)}px` }} />
                    <span className="font-mono text-[9px] text-ink-faint">{a.score}</span>
                  </div>
                ))}
              </div>
              <p className="mt-2 font-body text-[12px] text-ink-muted">
                Meilleur score : <b className="text-ink">{best} %</b>
                {last && attempts.length > 1 && ` · dernier : ${last.score} %`}
              </p>
            </div>
          )}
        </div>

        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            {format.platform}
            {format.niche && ` · ${format.niche}`} · {fmtTime(format.duration)}
          </p>
          <h1 className="mt-2 font-display text-[26px] font-semibold leading-tight text-ink sm:text-[34px]">{format.title}</h1>
          <GoTo href={format.nicheHref} className="mt-3">
            Les autres vidéos à faire et les phrases à copier
          </GoTo>

          <Section icon={Zap} title={`Le hook · 0 à ${fmtTime(b.hook.end)}`}>
            <p className="font-body text-[15px] leading-relaxed text-ink">{b.hook.what}</p>
            <p className="mt-2 font-body text-[14px] leading-relaxed text-ink-muted">
              <span className="text-accent-light">Pourquoi ça marche :</span> {b.hook.why}
            </p>
          </Section>

          <Section icon={Scissors} title="Seconde par seconde">
            <ol className="relative flex flex-col gap-2">
              {b.beats.map((beat, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => seek(beat.start)}
                    className="group grid w-full grid-cols-[74px_minmax(0,1fr)] gap-3 rounded-[14px] border border-ink/8 bg-ink/[0.02] p-3 text-left transition-colors hover:border-accent/40 hover:bg-accent/[0.06]"
                  >
                    <span className="font-mono text-[12px] text-accent-light group-hover:text-accent">
                      {beat.start.toFixed(0)}–{beat.end.toFixed(0)} s
                    </span>
                    <span>
                      <span className="block font-body text-[14px] leading-snug text-ink">{beat.what}</span>
                      {beat.text && (
                        <span className="mt-1.5 inline-block rounded-[6px] bg-white px-2 py-0.5 font-body text-[12px] font-semibold text-black">
                          « {beat.text} »
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </Section>

          <Section icon={Type} title="Le texte à l'écran">
            <p className="font-body text-[15px] leading-relaxed text-ink">{b.onScreenText}</p>
          </Section>

          <Section icon={Scissors} title="Le rythme">
            <p className="font-body text-[15px] leading-relaxed text-ink">{b.rhythm}</p>
            <CutBar fp={format.fingerprint} onSeek={seek} />
            <p className="mt-2 font-mono text-[11px] text-ink-faint">
              {format.fingerprint.cuts.length} coupes · {format.fingerprint.shotsPer10s} plans / 10 s · plan moyen {format.fingerprint.avgShot} s
            </p>
          </Section>

          <Section icon={Megaphone} title={b.cta.at != null ? `L'appel à l'action · ${fmtTime(b.cta.at)}` : "L'appel à l'action"}>
            <p className="font-body text-[15px] leading-relaxed text-ink">{b.cta.what}</p>
          </Section>

          {b.steps.length > 0 && (
            <Section icon={GitCompareArrows} title="Pour le reproduire">
              <ol className="flex flex-col gap-2.5">
                {b.steps.map((s, i) => (
                  <li key={i} className="flex gap-3 font-body text-[15px] leading-relaxed text-ink">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent/15 font-mono text-[12px] text-accent-light">
                      {i + 1}
                    </span>
                    {s}
                  </li>
                ))}
              </ol>
            </Section>
          )}
        </div>
      </div>

      {/* Phone: the button stays in reach while reading the breakdown. */}
      {!comparing && (
        <button
          type="button"
          onClick={openCompare}
          className="fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+76px)] z-30 flex h-[52px] items-center justify-center gap-2 rounded-pill bg-accent font-body text-[15px] font-semibold text-white shadow-[0_12px_40px_-8px_rgba(74,116,201,0.95)] lg:hidden"
        >
          <GitCompareArrows className="size-5" /> Comparer ma vidéo
        </button>
      )}

      {comparing && (
        <CompareFlow
          format={format}
          previousScore={last?.score ?? null}
          onClose={() => setComparing(false)}
          onResult={(a) => setAttempts((list) => [...list, a])}
        />
      )}
    </div>
  );
}

function Section({ icon: Icon, title, children }: { icon: typeof Zap; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="mb-3 flex items-center gap-2 font-display text-[18px] font-semibold text-ink">
        <Icon className="size-[18px] text-accent" /> {title}
      </h2>
      {children}
    </section>
  );
}

/** The video's timeline with a tick at each cut. */
export function CutBar({ fp, onSeek, className }: { fp: Fingerprint; onSeek?: (t: number) => void; className?: string }) {
  return (
    <div className={className ?? "relative mt-4 h-8 rounded-[8px] bg-ink/[0.06]"}>
      {fp.cuts.map((c, i) => (
        <button
          key={i}
          type="button"
          aria-label={`Coupe à ${c} s`}
          onClick={() => onSeek?.(c)}
          className="absolute top-1 h-6 w-[3px] -translate-x-1/2 rounded-full bg-accent hover:bg-accent-light"
          style={{ left: `${(c / fp.duration) * 100}%` }}
        />
      ))}
    </div>
  );
}
