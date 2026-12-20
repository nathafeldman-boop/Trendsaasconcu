// Shared shapes for "Formats viraux" (viral video formats).

/** One moment of the video, second by second. */
export type Beat = {
  start: number;
  end: number;
  /** What happens on screen (shot, action, framing). */
  what: string;
  /** Text shown on screen during this beat, "" when none. */
  text: string;
};

/** How a video is built — never what it is about. */
export type Breakdown = {
  hook: { end: number; what: string; why: string };
  beats: Beat[];
  onScreenText: string;
  rhythm: string;
  cta: { at: number | null; what: string };
  /** "How to reproduce it" steps. */
  steps: string[];
};

/** Measured in the browser from the video file. */
export type Fingerprint = {
  duration: number;
  /** Times (s) where the shot changes. */
  cuts: number[];
  shotsPer10s: number;
  avgShot: number;
  /** Time (s) of the first cut, or the duration when there is none. */
  firstCut: number;
};

export type Frame = { t: number; dataUrl: string };

export type Analysis = { fingerprint: Fingerprint; frames: Frame[] };

export type Fix = { at: number; issue: string; change: string };

export type CompareResult = {
  score: number;
  parts: { key: string; label: string; score: number; note: string }[];
  fixes: Fix[];
  /** The user's video, described with the same structure as the format. */
  mine: Breakdown;
};

export type ViralFormat = {
  id: string;
  slug: string;
  title: string;
  niche: string | null;
  platform: string;
  video_path: string | null;
  source_url: string | null;
  poster_path: string | null;
  duration_s: number;
  breakdown: Breakdown;
  fingerprint: Fingerprint;
  published: boolean;
  sort: number;
};

export function fmtTime(s: number) {
  const r = Math.max(0, Math.round(s));
  return r < 60 ? `${r} s` : `${Math.floor(r / 60)} min ${String(r % 60).padStart(2, "0")}`;
}
