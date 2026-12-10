"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { RotateCcw } from "lucide-react";

// For the creators' videos: a vertical casino reel of business ideas that
// spins about 3.5 s, with a soft "touk" each time a row passes the middle,
// and always lands on SaaS. The rows before it are shuffled on every spin.

const BUSINESSES: [string, string][] = [
  ["📦", "Dropshipping"],
  ["🍓", "Vente de fruits"],
  ["🤖", "IA"],
  ["🧸", "Vidéos pour enfants"],
  ["▶️", "Monétisation YouTube"],
  ["🎵", "Monétisation TikTok"],
  ["📈", "Marketing digital"],
  ["📣", "SMMA"],
  ["🎬", "Montage vidéo"],
  ["✂️", "Clipping"],
  ["💾", "Produits digitaux"],
  ["🧶", "Etsy"],
  ["📸", "OFM"],
  ["🤳", "OFM IA"],
  ["👕", "Resell Vinted"],
  ["🔁", "Achat-revente"],
  ["💨", "Resell de puff"],
  ["🖨️", "Print on demand"],
  ["🛒", "Amazon FBA"],
  ["🎥", "UGC"],
  ["🏠", "Airbnb"],
  ["🪙", "Crypto"],
  ["📉", "Trading"],
  ["🎓", "Formation en ligne"],
  ["🧠", "Coaching"],
  ["✉️", "Newsletter"],
  ["📱", "Application mobile"],
];
const SAAS: [string, string] = ["💻", "SaaS"];

const ROW = 88; // px per row
const VISIBLE = 5; // rows in the window (odd: the middle one is the pick)

// The cadence of the reference video: about 1.1 s of fast ticks (one row
// every 50 ms), then each row takes longer, down to a slow crawl of nearly
// a second for the last ones (≈ 5 s in all). One tick per row passing.
const FAST = Array.from({ length: 22 }, () => 50);
const TAIL = [60, 65, 70, 80, 85, 95, 100, 110, 130, 150, 175, 205, 240, 290, 370, 510, 720, 920];
const INTERVALS = [...FAST, ...TAIL];
const ROWS_BEFORE = INTERVALS.length + 2; // rows before SaaS (the window starts 2 rows above)

function shuffled<T>(list: T[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A reel: padding rows, ROWS_BEFORE shuffled ideas (no two alike in a row), SaaS, padding. */
function buildReel(): [string, string][] {
  const rows: [string, string][] = [];
  let pool: [string, string][] = [];
  while (rows.length < ROWS_BEFORE) {
    if (!pool.length) pool = shuffled(BUSINESSES);
    const next = pool.pop()!;
    if (rows.length && rows[rows.length - 1][1] === next[1]) continue;
    rows.push(next);
  }
  const pad = shuffled(BUSINESSES).slice(0, 2);
  return [...rows, SAAS, ...pad];
}

/** Tick times (ms from the start), one per row. */
const TICKS = INTERVALS.reduce<number[]>((acc, ms) => [...acc, (acc[acc.length - 1] ?? 0) + ms], []);
const SPIN_MS = TICKS[TICKS.length - 1];

/** Rows travelled at a given time: linear between ticks, eased into the last one. */
function rowsAt(ms: number) {
  if (ms >= SPIN_MS) return TICKS.length;
  const k = TICKS.findIndex((t) => t > ms);
  const from = k === 0 ? 0 : TICKS[k - 1];
  const f = (ms - from) / (TICKS[k] - from);
  return k + (k === TICKS.length - 1 ? 1 - Math.pow(1 - f, 2) : f);
}

/** A short, soft wooden "touk", made on the fly (no audio file). */
function useTick() {
  const ctx = useRef<AudioContext | null>(null);
  const ensure = () => {
    if (!ctx.current) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx.current = new AC();
    }
    if (ctx.current.state === "suspended") void ctx.current.resume();
    return ctx.current;
  };
  const tick = (final = false) => {
    const ac = ctx.current;
    if (!ac) return;
    const t = ac.currentTime;
    // The click: a few ms of filtered noise.
    const len = Math.floor(ac.sampleRate * 0.012);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const noise = ac.createBufferSource();
    noise.buffer = buf;
    const band = ac.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = final ? 1800 : 2600;
    band.Q.value = 1.2;
    const ng = ac.createGain();
    ng.gain.value = final ? 0.55 : 0.4;
    noise.connect(band).connect(ng).connect(ac.destination);
    noise.start(t);
    // The wooden body: a short falling tone.
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(final ? 420 : 620, t);
    osc.frequency.exponentialRampToValueAtTime(final ? 160 : 240, t + (final ? 0.1 : 0.04));
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(final ? 0.45 : 0.25, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + (final ? 0.18 : 0.06));
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  };
  /** A short, bright two-note chime when SaaS lights up. */
  const chime = () => {
    const ac = ctx.current;
    if (!ac) return;
    [880, 1320].forEach((f, i) => {
      const t = ac.currentTime + i * 0.09;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + 0.55);
    });
  };
  return { ensure, tick, chime };
}

export function BusinessWheel() {
  const [reel, setReel] = useState<[string, string][]>(() => BUSINESSES.slice(0, VISIBLE));
  const [offset, setOffset] = useState(0);
  const [phase, setPhase] = useState<"idle" | "spinning" | "done">("idle");
  const frame = useRef<number | null>(null);
  const { ensure, tick, chime } = useTick();

  useEffect(() => () => {
    if (frame.current) cancelAnimationFrame(frame.current);
  }, []);

  function spin() {
    if (phase === "spinning") return;
    ensure();
    const next = buildReel();
    setReel(next);
    setOffset(0);
    setPhase("spinning");
    const start = performance.now();
    let lastRow = 0;
    const step = (now: number) => {
      const ms = now - start;
      const rows = rowsAt(ms);
      setOffset(rows * ROW);
      const passed = Math.floor(rows + 0.0001);
      if (passed > lastRow) {
        lastRow = passed;
        tick(passed === TICKS.length);
        navigator.vibrate?.(4);
      }
      if (ms < SPIN_MS) frame.current = requestAnimationFrame(step);
      else {
        navigator.vibrate?.([20, 30, 40]);
        window.setTimeout(() => {
          setPhase("done");
          chime();
        }, 280);
      }
    };
    frame.current = requestAnimationFrame(step);
  }

  const half = Math.floor(VISIBLE / 2);
  const centerRow = Math.round(offset / ROW) + half;

  return (
    <div className="fixed inset-0 z-[250] flex flex-col items-center justify-between overflow-hidden bg-black px-5 pb-8 pt-10 font-body text-white">
      <div className="text-center">
        <p className="font-display text-[22px] font-bold tracking-[-0.04em] text-white/60">SaaSFounder.fr</p>
        <h1 className="mt-4 font-display text-[34px] font-bold leading-[1.05] tracking-[-0.04em] sm:text-[44px]">
          Quel business je devrais lancer ?
        </h1>
      </div>

      <div className="relative w-full max-w-[420px]" style={{ height: ROW * VISIBLE }}>
        {/* the reel */}
        <div className="absolute inset-0 overflow-hidden rounded-[28px] border-2 border-white/15 bg-[#0d0d0f]">
          <div style={{ transform: `translateY(${-offset}px)` }} className="will-change-transform">
            {reel.map(([emoji, label], i) => {
              const isCenter = i === centerRow;
              const isWin = phase === "done" && isCenter;
              return (
                <div key={`${i}-${label}`} className="flex items-center justify-center gap-3" style={{ height: ROW }}>
                  <span className="text-[34px]">{emoji}</span>
                  <span
                    className={`font-display text-[28px] font-bold tracking-[-0.03em] transition-colors duration-300 ${isWin ? "text-black" : isCenter ? "text-white" : "text-white/35"}`}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
          {/* fade top and bottom */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#0d0d0f] to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0d0d0f] to-transparent" />
        </div>
        {/* the frame on the middle row */}
        <motion.div
          animate={phase === "done" ? { scale: [1, 1.06, 1], backgroundColor: "#ffffff" } : { scale: 1, backgroundColor: "rgba(255,255,255,0)" }}
          transition={{ duration: 0.45 }}
          className="pointer-events-none absolute inset-x-3 -z-0 rounded-[18px] border-2 border-white"
          style={{ top: ROW * half, height: ROW }}
        />
        {phase === "done" && (
          <div className="pointer-events-none absolute inset-x-3 flex items-center justify-center gap-3" style={{ top: ROW * half, height: ROW }}>
            <span className="text-[34px]">{SAAS[0]}</span>
            <span className="font-display text-[30px] font-bold tracking-[-0.03em] text-black">{SAAS[1]}</span>
          </div>
        )}
        {/* side pointers */}
        <span className="absolute -left-3 top-1/2 size-0 -translate-y-1/2 border-y-[12px] border-l-[16px] border-y-transparent border-l-white" />
        <span className="absolute -right-3 top-1/2 size-0 -translate-y-1/2 border-y-[12px] border-r-[16px] border-y-transparent border-r-white" />
      </div>

      <div className="flex w-full max-w-[420px] flex-col items-center gap-3">
        <p className="h-6 text-center text-[17px] font-semibold text-white/80">
          {phase === "done" ? "Le business qui te rapporte tous les mois." : phase === "spinning" ? "…" : ""}
        </p>
        <button
          type="button"
          onClick={spin}
          disabled={phase === "spinning"}
          className="flex h-16 w-full items-center justify-center gap-2 rounded-[18px] bg-white text-[20px] font-bold text-black transition-opacity disabled:opacity-40"
        >
          {phase === "done" ? (
            <>
              <RotateCcw className="size-5" /> Relancer
            </>
          ) : (
            "Lancer la roue"
          )}
        </button>
      </div>
    </div>
  );
}
