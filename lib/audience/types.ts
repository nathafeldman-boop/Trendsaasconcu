import { z } from "zod";

// "Visiteurs": the statistics of the member's own site. Shared by the tab,
// its API routes and the page. The database side is migration 0060.

export const PERIODS = [
  { days: 1, label: "Aujourd'hui" },
  { days: 7, label: "7 jours" },
  { days: 30, label: "30 jours" },
] as const;

export const MAX_STEPS = 8;

/** v = any visit, p = page, c = click on a button, e = event sent by the site. */
export const StepSchema = z.object({ t: z.enum(["v", "p", "c", "e"]), v: z.string().trim().max(80) });
export const FunnelSchema = z.array(StepSchema).min(2).max(MAX_STEPS);
export type FunnelStep = z.infer<typeof StepSchema>;

type Count = { name: string; n: number };

export type Report = {
  visitors: number;
  views: number;
  /** Visitors who did a single thing: they left at once. */
  single: number;
  /** Visitors over the same length of time just before. */
  before: number;
  live: { path: string; n: number }[];
  days: { d: string; n: number }[];
  pages: { path: string; n: number; leave: number }[];
  clicks: Count[];
  events: Count[];
  sources: Count[];
  devices: Count[];
  countries: Count[];
  journeys: {
    visitor: string;
    source: string;
    device: string;
    country: string | null;
    last_at: string;
    n: number;
    steps: { k: "p" | "c" | "e"; n: string; at: string }[];
  }[];
};

export type FunnelResult = { counts: number[]; sources: { name: string; n: number; done: number }[] };

export const AdviceSchema = z.object({
  constat: z.string(),
  actions: z.array(z.object({ titre: z.string(), pourquoi: z.string(), prompt: z.string() })),
});
export type Advice = z.infer<typeof AdviceSchema> & { at: string };

export type Stats = {
  site: { key: string; domain: string; otherHost: string | null; connected: boolean };
  days: number;
  report: Report;
  steps: FunnelStep[];
  /** False: the steps are our suggestion, not saved yet. */
  saved: boolean;
  funnel: FunnelResult | null;
  usage: { used: number; quota: number };
  advice: Advice | null;
};

/** "https://www.MonSite.fr/page" → "monsite.fr"; null when it isn't an address. */
export function cleanDomain(value: string) {
  const raw = value.trim().toLowerCase();
  if (!raw) return null;
  try {
    const host = new URL(/^https?:\/\//.test(raw) ? raw : `https://${raw}`).hostname.replace(/^www\./, "");
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) && !/^[\d.]+$/.test(host) && host.length <= 200 ? host : null;
  } catch {
    return null;
  }
}

const COMMON_STEPS = [
  /tarif|pricing|prix|offre|plans?$/i,
  /inscription|sign-?up|register|commencer|start|onboarding/i,
  /paiement|checkout|commande|payment/i,
  /merci|success|thank|bienvenue|welcome|dashboard|espace/i,
];

/** A first funnel from what visitors already do, until the member picks their own. */
export function suggestFunnel(report: Report): FunnelStep[] {
  const steps: FunnelStep[] = [{ t: "v", v: "" }];
  for (const pattern of COMMON_STEPS) {
    const page = report.pages.find((p) => p.path !== "/" && pattern.test(p.path) && !steps.some((s) => s.v === p.path));
    if (page) steps.push({ t: "p", v: page.path });
  }
  for (const event of [/inscri|sign/i, /pai|pay|achat|vente/i]) {
    const found = report.events.find((e) => event.test(e.name));
    if (found) steps.push({ t: "e", v: found.name });
  }
  if (steps.length === 1) {
    if (report.clicks[0]) steps.push({ t: "c", v: report.clicks[0].name });
    else if (report.pages[1]) steps.push({ t: "p", v: report.pages[1].path });
  }
  return steps.slice(0, MAX_STEPS);
}

export function stepLabel(step: FunnelStep) {
  if (step.t === "v") return "Arrive sur ton site";
  if (step.t === "p") return step.v === "/" ? "Voit la page d'accueil" : `Voit ${step.v}`;
  return step.t === "c" ? `Clique sur « ${step.v} »` : step.v.charAt(0).toUpperCase() + step.v.slice(1);
}

export function percent(part: number, whole: number) {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

/** "46 %", and "0,5 %" when it is small: a rounded 0 would hide real sales. */
export function percentLabel(part: number, whole: number) {
  const value = whole > 0 ? (part / whole) * 100 : 0;
  return `${value.toLocaleString("fr-FR", { maximumFractionDigits: value < 10 ? 1 : 0 })} %`;
}

/** The step where the most visitors are lost, or null while there is too little to say. */
export function biggestLeak(counts: number[]) {
  let at = -1;
  let lost = 0;
  counts.forEach((n, i) => {
    const gone = i ? counts[i - 1] - n : 0;
    if (gone > lost) {
      lost = gone;
      at = i;
    }
  });
  return at > 0 ? { index: at, lost } : null;
}

export const DEVICES: Record<string, string> = { m: "Téléphone", t: "Tablette", o: "Ordinateur" };

const SOURCES: Record<string, string> = {
  direct: "Direct (lien, favori)",
  tiktok: "TikTok",
  instagram: "Instagram",
  facebook: "Facebook",
  youtube: "YouTube",
  google: "Google",
  bing: "Bing",
  x: "X",
  linkedin: "LinkedIn",
  snapchat: "Snapchat",
};
export const sourceLabel = (name: string) => SOURCES[name] ?? name;

export function countryLabel(code: string) {
  try {
    return new Intl.DisplayNames(["fr"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}
