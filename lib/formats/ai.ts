import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { imageBlockFromDataUrl } from "@/lib/claude/client";
import type { Breakdown, CompareResult, Fingerprint, Frame } from "./types";

// Claude reads a video as ~1 frame per second plus the cuts measured in the
// browser. Everything here is about HOW the video is built, never its topic.

const BeatSchema = z.object({
  start: z.number(),
  end: z.number(),
  what: z.string(),
  text: z.string(),
});

export const BreakdownSchema = z.object({
  hook: z.object({ end: z.number(), what: z.string(), why: z.string() }),
  beats: z.array(BeatSchema),
  onScreenText: z.string(),
  rhythm: z.string(),
  cta: z.object({ at: z.number().nullable(), what: z.string() }),
  steps: z.array(z.string()),
});

export const FormatAnalysisSchema = z.object({
  title: z.string(),
  niche: z.string(),
  breakdown: BreakdownSchema,
});

export const CompareSchema = z.object({
  mine: BreakdownSchema,
  hookStyle: z.number(),
  structure: z.number(),
  onScreenText: z.number(),
  notes: z.object({ hook: z.string(), structure: z.string(), text: z.string(), cta: z.string() }),
  fixes: z.array(z.object({ at: z.number(), issue: z.string(), change: z.string() })),
});

const BREAKDOWN_RULES = `Décris la CONSTRUCTION de la vidéo, jamais son sujet :
- hook : jusqu'à quelle seconde va l'accroche (hook.end), ce qui se passe (plan, texte, geste, question choc…) et pourquoi ça retient.
- beats : la vidéo découpée seconde par seconde en moments (start/end en secondes, du début à la fin, sans trou), 4 à 10 moments maximum, avec ce qu'on voit (type de plan, cadrage, action) et le texte affiché à l'écran ("" si aucun).
- onScreenText : le style du texte à l'écran (taille, position, quantité, rythme d'apparition).
- rhythm : le rythme (durée des plans, coupes, accélérations), en t'appuyant sur les coupes mesurées.
- cta : la seconde de l'appel à l'action (null s'il n'y en a pas) et sa forme.
Écris en français, tutoiement, phrases courtes et concrètes (une ou deux phrases par champ). N'invente rien que les images ne montrent pas ; le son n'est pas fourni.`;

function framesContent(frames: Frame[], label: string): Anthropic.ContentBlockParam[] {
  const blocks: Anthropic.ContentBlockParam[] = [];
  for (const f of frames) {
    const img = imageBlockFromDataUrl(f.dataUrl);
    if (!img) continue;
    blocks.push({ type: "text", text: `${label} — ${f.t.toFixed(1)} s` }, img);
  }
  return blocks;
}

function fingerprintText(fp: Fingerprint) {
  return `Durée ${fp.duration} s · ${fp.cuts.length} coupes (${fp.cuts.join(" s, ") || "aucune"}${fp.cuts.length ? " s" : ""}) · ${fp.shotsPer10s} plans / 10 s · plan moyen ${fp.avgShot} s · 1re coupe à ${fp.firstCut} s`;
}

export const FORMAT_SYSTEM = `Tu es l'analyste vidéo de SaaSFounder. Tu décortiques des vidéos virales courtes (TikTok, Reels, Shorts) pour qu'un débutant puisse reproduire leur FORMAT.\n\n${BREAKDOWN_RULES}\n- steps : 4 à 6 étapes pour reproduire ce format avec son propre sujet.\n- title : un nom court du format (ex : « Le faux chat ChatGPT », « Avant / après en 3 plans »), sans le sujet de la vidéo.\n- niche : le type de compte qui l'utilise (ex : business, lifestyle, éducation).`;

export function formatAnalysisMessage(frames: Frame[], fp: Fingerprint): Anthropic.MessageParam {
  return {
    role: "user",
    content: [
      { type: "text", text: `Mesures de la vidéo : ${fingerprintText(fp)}.\nVoici les images clés, dans l'ordre :` },
      ...framesContent(frames, "Image"),
      { type: "text", text: "Décortique ce format." },
    ],
  };
}

export const COMPARE_SYSTEM = `Tu es le coach vidéo de SaaSFounder. Un membre essaie de reproduire un format viral. Tu compares SA vidéo au format de référence sur la CONSTRUCTION uniquement : accroche, enchaînement des moments, texte à l'écran, rythme, appel à l'action. Le sujet de sa vidéo est libre : ne le juge jamais et ne le pénalise jamais.

1. mine : décris sa vidéo avec la même structure que la référence, en version courte (réponse rapide attendue).
${BREAKDOWN_RULES}
- Pour mine : 3 à 6 moments maximum, une phrase courte par champ.
- steps : [].
2. Notes de 0 à 100 (100 = construite exactement comme la référence) :
- hookStyle : la forme de l'accroche (même mécanique, même immédiateté).
- structure : l'enchaînement des moments (mêmes étapes, même ordre, mêmes proportions).
- onScreenText : le texte à l'écran (présence, style, quantité, rythme).
Sois exigeant mais juste : une vidéo très proche dans sa construction a 85+ même si le sujet est différent.
3. notes : une phrase par critère (hook, structure, text, cta) qui dit ce qui colle ou pas.
4. fixes : 2 à 5 corrections, de la plus importante à la moins importante. « at » = la seconde exacte dans SA vidéo. « issue » = le problème, « change » = l'action précise. Exemple : at 0, issue « Ton hook arrive à 4 s », change « Coupe les 4 premières secondes et ouvre directement sur la phrase choc ». Ne propose rien sur le sujet.`;

export function compareMessage(
  ref: { breakdown: Breakdown; fingerprint: Fingerprint },
  mine: { frames: Frame[]; fingerprint: Fingerprint }
): Anthropic.MessageParam {
  return {
    role: "user",
    content: [
      {
        type: "text",
        text: `FORMAT DE RÉFÉRENCE\nMesures : ${fingerprintText(ref.fingerprint)}.\nDécomposition :\n${JSON.stringify(ref.breakdown)}\n\nMA VIDÉO\nMesures : ${fingerprintText(mine.fingerprint)}.\nImages clés, dans l'ordre :`,
      },
      ...framesContent(mine.frames, "Ma vidéo"),
      { type: "text", text: "Compare la construction de ma vidéo au format." },
    ],
  };
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const ratio = (a: number, b: number) => (Math.max(a, b) <= 0 ? 1 : Math.min(a, b) / Math.max(a, b));

/** Final fidelity score: measured parts (timing, rhythm, length) + Claude's structural reading. */
export function scoreComparison(
  ref: { breakdown: Breakdown; fingerprint: Fingerprint },
  mineFp: Fingerprint,
  ai: z.infer<typeof CompareSchema>
): CompareResult {
  const refHook = ref.breakdown.hook.end;
  const myHook = ai.mine.hook.end;
  const hookTiming = clamp(100 - Math.max(0, Math.abs(myHook - refHook) - 0.5) * 22);
  const hook = clamp(hookTiming * 0.5 + ai.hookStyle * 0.5);

  const rhythm = clamp(
    (ratio(mineFp.shotsPer10s, ref.fingerprint.shotsPer10s) * 0.6 + ratio(mineFp.firstCut, ref.fingerprint.firstCut) * 0.4) * 100
  );

  const refCta = ref.breakdown.cta.at;
  const myCta = ai.mine.cta.at;
  let cta: number;
  if (refCta == null) cta = myCta == null ? 100 : 80;
  else if (myCta == null) cta = 20;
  else cta = clamp(100 - Math.abs(myCta / mineFp.duration - refCta / ref.fingerprint.duration) * 200);

  const length = clamp(ratio(mineFp.duration, ref.fingerprint.duration) * 100);
  const structure = clamp(ai.structure);
  const text = clamp(ai.onScreenText);

  const parts = [
    { key: "hook", label: "Hook", score: hook, weight: 25, note: ai.notes.hook },
    { key: "structure", label: "Structure", score: structure, weight: 25, note: ai.notes.structure },
    { key: "rhythm", label: "Rythme", score: rhythm, weight: 20, note: `${mineFp.shotsPer10s} plans / 10 s chez toi, ${ref.fingerprint.shotsPer10s} dans le format.` },
    { key: "text", label: "Texte à l'écran", score: text, weight: 15, note: ai.notes.text },
    { key: "cta", label: "Appel à l'action", score: cta, weight: 10, note: ai.notes.cta },
    { key: "length", label: "Durée", score: length, weight: 5, note: `${Math.round(mineFp.duration)} s chez toi, ${Math.round(ref.fingerprint.duration)} s dans le format.` },
  ];
  const score = clamp(parts.reduce((s, p) => s + p.score * p.weight, 0) / 100);

  const fixes = ai.fixes
    .map((f) => ({ at: Math.max(0, Math.min(mineFp.duration, f.at)), issue: f.issue.trim(), change: f.change.trim() }))
    .filter((f) => f.issue && f.change)
    .slice(0, 5);

  return {
    score,
    parts: parts.map((p) => ({ key: p.key, label: p.label, score: p.score, note: p.note })),
    fixes,
    mine: ai.mine,
  };
}

/** Light server-side checks on what the browser sends. */
export const FramesInput = z.object({
  frames: z.array(z.object({ t: z.number().min(0).max(600), dataUrl: z.string().max(400_000) })).min(2).max(45),
  fingerprint: z.object({
    duration: z.number().positive().max(600),
    cuts: z.array(z.number()).max(400),
    shotsPer10s: z.number().min(0),
    avgShot: z.number().min(0),
    firstCut: z.number().min(0),
  }),
});
