"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Bebas_Neue } from "next/font/google";

// The condensed, bold capitals of the reference video.
const bebas = Bebas_Neue({ subsets: ["latin"], weight: "400", preload: false });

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
const SAAS: [string, string] = ["", "SaaS"];

/** The Christmas wheel (/roue-noel): rich people's gifts, all over 5 000 €. Lands on one at random. */
export const RICH_GIFTS: [string, string][] = [
  ["", "Rolex Daytona"],
  ["", "Tesla Model S"],
  ["", "Porsche GT3 RS"],
  ["", "Lamborghini Urus"],
  ["", "Ferrari SF90"],
  ["", "Patek Philippe"],
  ["", "Royal Oak"],
  ["", "Richard Mille"],
  ["", "Birkin Hermès"],
  ["", "Classe G"],
  ["", "Range Rover"],
  ["", "McLaren 720S"],
  ["", "Rolls-Royce"],
  ["", "Bentley"],
  ["", "Porsche 911 Turbo"],
  ["", "Audi RS6"],
  ["", "Lingot d'or"],
  ["", "Diamant 2 carats"],
  ["", "Jet privé"],
  ["", "Yacht"],
  ["", "Appart à Dubaï"],
  ["", "Maldives"],
  ["", "Jet-ski"],
  ["", "BMW S1000RR"],
  ["", "Sac Chanel"],
  ["", "Hublot"],
];

const VISIBLE = 3; // rows in the window (odd: the middle one is the pick): few rows, huge letters

// The cadence of the reference video: about 1.1 s of fast ticks (one row
// every 50 ms), then each row takes longer, down to a slow crawl of nearly
// a second for the last ones (≈ 5 s in all). One tick per row passing.
const FAST = Array.from({ length: 22 }, () => 50);
const TAIL = [60, 65, 70, 80, 85, 95, 100, 110, 130, 150, 175, 205, 240, 290, 370, 510, 720, 920];
const INTERVALS = [...FAST, ...TAIL];
const ROWS_BEFORE = INTERVALS.length + Math.floor(VISIBLE / 2); // rows before SaaS (the window starts half a window above)

function shuffled<T>(list: T[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A reel: padding rows, ROWS_BEFORE shuffled ideas (no two alike in a row), SaaS, padding. */
function buildReel(items: [string, string][], target?: [string, string]): [string, string][] {
  const pick = target ?? items[Math.floor(Math.random() * items.length)];
  const rows: [string, string][] = [];
  let pool: [string, string][] = [];
  while (rows.length < ROWS_BEFORE) {
    if (!pool.length) pool = shuffled(items);
    const next = pool.pop()!;
    if (rows.length && rows[rows.length - 1][1] === next[1]) continue;
    rows.push(next);
  }
  if (rows[rows.length - 1][1] === pick[1]) rows[rows.length - 1] = items.find((i) => i[1] !== pick[1])!;
  const pad = shuffled(items).slice(0, 2);
  return [...rows, pick, ...pad];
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

export function BusinessWheel({ items = BUSINESSES, target = SAAS }: { items?: [string, string][]; target?: [string, string] | null } = {}) {
  const [reel, setReel] = useState<[string, string][]>(() => items.slice(0, VISIBLE));
  // Rows travelled (the reel's position), and the row height for this screen.
  const [pos, setPos] = useState(0);
  const [row, setRow] = useState(120);
  const [width, setWidth] = useState(1000);
  const [phase, setPhase] = useState<"idle" | "spinning" | "done">("idle");
  const frame = useRef<number | null>(null);
  const { ensure, tick, chime } = useTick();

  useEffect(() => {
    // Five rows fill most of the screen, on a phone and on a computer.
    const fit = () => {
      setRow(Math.round(Math.max(110, (window.innerHeight - 200) / VISIBLE)));
      setWidth(window.innerWidth - 32);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, []);

  function spin() {
    if (phase === "spinning") return;
    ensure();
    const next = buildReel(items, target ?? undefined);
    setReel(next);
    setPos(0);
    setPhase("spinning");
    const start = performance.now();
    let lastRow = 0;
    const step = (now: number) => {
      const ms = now - start;
      const rows = rowsAt(ms);
      setPos(rows);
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

  useEffect(() => {
    // Space or Enter spins too, for filming without a visible click.
    const key = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        spin();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const half = Math.floor(VISIBLE / 2);
  const centerRow = Math.round(pos) + half;
  const done = phase === "done";
  const text = Math.round(row * 0.82);

  return (
    <div
      data-fullscreen
      className={`${bebas.className} fixed inset-0 z-[250] flex select-none flex-col overflow-hidden text-white`}
      style={{ background: "radial-gradient(120% 90% at 50% 40%, #b3121b 0%, #7d0a10 45%, #3a0306 100%)" }}
      onClick={phase === "idle" ? spin : undefined}
    >
      {/* window bar, like the reference */}
      <div className="flex shrink-0 items-center gap-4 px-6 pt-6 sm:px-10 sm:pt-8">
        <span className="flex gap-2">
          <span className="size-3.5 rounded-full bg-[#ff5f57]" />
          <span className="size-3.5 rounded-full bg-[#3b82f6]" />
          <span className="size-3.5 rounded-full bg-[#28c840]" />
        </span>
      </div>
      <h1 className="shrink-0 px-6 text-center text-[clamp(34px,6vw,84px)] leading-none tracking-[0.02em]">
        Laisse le destin <span className="text-[#ff5a3c]">décider.</span>
      </h1>

      <div className="relative mx-auto my-auto w-full max-w-none px-3 sm:px-8" style={{ height: row * VISIBLE }}>
        <div
          className="relative h-full overflow-hidden"
          style={{ maskImage: "linear-gradient(transparent, #000 24%, #000 76%, transparent)", WebkitMaskImage: "linear-gradient(transparent, #000 24%, #000 76%, transparent)" }}
        >
          {/* the bar on the middle row */}
          <motion.div
            className="absolute inset-x-0 rounded-[14px]"
            style={{ top: row * half + row * 0.08, height: row * 0.84 }}
            animate={
              done
                ? { background: "linear-gradient(90deg,#0f9d4a,#22c55e,#0f9d4a)", boxShadow: "0 0 60px 6px rgba(34,197,94,0.65)" }
                : { background: "linear-gradient(90deg,#d10f1c,#ff2a36,#d10f1c)", boxShadow: "0 0 50px 4px rgba(255,42,54,0.55)" }
            }
            transition={{ duration: 0.25 }}
          />
          <div className="relative will-change-transform" style={{ transform: `translateY(${-pos * row}px)` }}>
            {reel.map(([, label], i) => {
              const d = Math.abs(i - (pos + half));
              return (
                <div key={`${i}-${label}`} className="flex items-center justify-center" style={{ height: row }}>
                  <span
                    className="whitespace-nowrap uppercase leading-none tracking-[0.02em]"
                    style={{
                      // Long names shrink to fit the width (Bebas is about 0.42 em per letter).
                      fontSize: Math.min(text, Math.floor(width / (label.length * 0.44))),
                      color: "#fff",
                      opacity: i === centerRow ? 1 : Math.max(0.18, 0.75 - d * 0.22),
                      textShadow: i === centerRow ? "0 2px 18px rgba(0,0,0,0.35)" : "none",
                    }}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 justify-center px-6 pb-8">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            spin();
          }}
          disabled={phase === "spinning"}
          className="h-14 w-full max-w-sm rounded-[14px] bg-white text-[28px] tracking-[0.04em] text-[#b3121b] transition-opacity disabled:opacity-0"
        >
          {done ? "Relancer" : "Lancer"}
        </button>
      </div>
    </div>
  );
}
