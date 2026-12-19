"use client";

import type { Analysis, Fingerprint, Frame } from "./types";

// Reads a video in the browser (the file never leaves the device): finds the
// cuts by comparing small frames, and keeps ~1 frame per second, small and
// compressed, for Claude to read the structure (hook, text on screen, CTA).

const DIFF_FPS = 4; // samples per second for cut detection
const DIFF_W = 48;
const MAX_FRAMES = 40;
const FRAME_W = 288;
const MAX_DURATION = 180;

function loadVideo(src: string) {
  return new Promise<HTMLVideoElement>((resolve, reject) => {
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.crossOrigin = "anonymous";
    v.onloadeddata = () => resolve(v);
    v.onerror = () => reject(new Error("Impossible de lire cette vidéo. Essaie un MP4 ou un MOV."));
    v.src = src;
    v.load();
  });
}

function seek(v: HTMLVideoElement, t: number) {
  return new Promise<void>((resolve) => {
    const done = () => {
      v.removeEventListener("seeked", done);
      resolve();
    };
    v.addEventListener("seeked", done);
    v.currentTime = Math.min(t, Math.max(0, v.duration - 0.05));
    // Some browsers skip "seeked" for a no-op seek.
    setTimeout(done, 1500);
  });
}

export function fingerprintFrom(cuts: number[], duration: number): Fingerprint {
  const shots = cuts.length + 1;
  return {
    duration: Math.round(duration * 10) / 10,
    cuts: cuts.map((c) => Math.round(c * 10) / 10),
    shotsPer10s: Math.round((shots / Math.max(duration, 1)) * 100) / 10,
    avgShot: Math.round((duration / shots) * 10) / 10,
    firstCut: Math.round((cuts[0] ?? duration) * 10) / 10,
  };
}

export async function analyzeVideo(src: string, onProgress?: (p: number, frame?: Frame) => void): Promise<Analysis> {
  const v = await loadVideo(src);
  if (!Number.isFinite(v.duration) || v.duration <= 0) throw new Error("Durée de la vidéo illisible.");
  const duration = Math.min(v.duration, MAX_DURATION);
  const ratio = v.videoHeight && v.videoWidth ? v.videoHeight / v.videoWidth : 16 / 9;

  const small = document.createElement("canvas");
  small.width = DIFF_W;
  small.height = Math.round(DIFF_W * ratio);
  const sctx = small.getContext("2d", { willReadFrequently: true });
  const big = document.createElement("canvas");
  big.width = FRAME_W;
  big.height = Math.round(FRAME_W * ratio);
  const bctx = big.getContext("2d");
  if (!sctx || !bctx) throw new Error("Ton navigateur ne peut pas analyser la vidéo.");

  // Long videos: fewer samples, so the analysis stays under ~300 seeks.
  const step = Math.max(1 / DIFF_FPS, duration / 300);
  const frameEvery = Math.max(1, duration / MAX_FRAMES);
  let nextFrameAt = 0;
  let prev: Uint8ClampedArray | null = null;
  const diffs: { t: number; d: number }[] = [];
  const frames: Frame[] = [];

  for (let t = 0; t < duration; t += step) {
    await seek(v, t);
    sctx.drawImage(v, 0, 0, small.width, small.height);
    const px = sctx.getImageData(0, 0, small.width, small.height).data;
    if (prev) {
      let sum = 0;
      for (let i = 0; i < px.length; i += 4) {
        sum += Math.abs(px[i] - prev[i]) + Math.abs(px[i + 1] - prev[i + 1]) + Math.abs(px[i + 2] - prev[i + 2]);
      }
      // The cut happened between the previous sample and this one.
      diffs.push({ t: t - step / 2, d: sum / (px.length / 4) / 3 });
    }
    prev = px;
    if (t >= nextFrameAt) {
      bctx.drawImage(v, 0, 0, big.width, big.height);
      const frame = { t: Math.round(t * 10) / 10, dataUrl: big.toDataURL("image/jpeg", 0.6) };
      frames.push(frame);
      nextFrameAt += frameEvery;
      onProgress?.(t / duration, frame);
    } else {
      onProgress?.(t / duration);
    }
  }

  // A cut is a frame difference well above the video's usual motion.
  const sorted = diffs.map((d) => d.d).sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
  const threshold = Math.max(28, median * 3.5);
  const cuts: number[] = [];
  for (const { t, d } of diffs) {
    if (d >= threshold && (cuts.length === 0 || t - cuts[cuts.length - 1] >= 0.5)) cuts.push(t);
  }

  v.removeAttribute("src");
  v.load();
  return { fingerprint: fingerprintFrom(cuts, duration), frames };
}
