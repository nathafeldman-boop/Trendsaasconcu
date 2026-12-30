// The whole visit → paid funnel, screen by screen, for /admin/entonnoir.
// Keys: "page_view", "step:<onboarding id>" (components/onboarding/funnel.ts)
// or an event name; "|" separates alternatives (an older screen name).

import { SIGNUP_FUNNEL } from "@/lib/admin/signup-funnel";

export type Phase = "visite" | "questionnaire" | "compte" | "après le compte" | "paiement";
export type VisitStep = { id: string; label: string; keys: string; phase: Phase };

const PRE: [string, string][] = [
  ["dream", "Ton rêve"],
  ["trust", "Ils nous font confiance"],
  ["experience", "Ton expérience"],
  ["saas101", "C'est quoi un SaaS"],
  ["currentIncome", "Ses revenus actuels"],
  ["platforms", "Ses plateformes"],
  ["site", "A-t-il un SaaS en ligne"],
  ["siteUrl", "L'adresse de son site"],
  ["analysis", "Analyse du profil"],
  ["almost", "Tu y es presque"],
  ["brake", "Ce qui te freine"],
  ["persistence", "Ta persévérance"],
  ["hours", "Ton temps dispo"],
  ["revenueGoal", "Ton objectif de revenus"],
  ["loading", "Analyse en cours"],
  ["projection", "Ta projection"],
  ["diagnosis", "Ton diagnostic"],
  ["welcome", "Bienvenue"],
  ["ideaIntro", "Ton idée arrive"],
  ["ai", "L'IA construit ton SaaS"],
  ["life", "Ta vie dans 6 mois"],
];

export const VISIT_FUNNEL: VisitStep[] = [
  { id: "visit", label: "Visite le site", keys: "page_view", phase: "visite" },
  ...PRE.map(([id, label], i): VisitStep => ({ id, label: i === 0 ? `Commence le questionnaire · ${label}` : label, keys: `step:${id}`, phase: "questionnaire" })),
  { id: "account", label: "Écran de création de compte", keys: "step:account", phase: "compte" },
  { id: "signup", label: "Crée son compte", keys: "signup_completed", phase: "compte" },
  ...SIGNUP_FUNNEL.slice(1, -4).map((s): VisitStep => ({ id: s.id, label: s.label, keys: s.keys.join("|"), phase: "après le compte" })),
  { id: "plans", label: "Page des formules", keys: "step:plans|pricing_viewed", phase: "paiement" },
  { id: "checkout", label: "Clique sur une formule", keys: "checkout_clicked|plan_selected", phase: "paiement" },
  { id: "stripe", label: "Ouvre la page Stripe", keys: "terms_accepted", phase: "paiement" },
  { id: "paid", label: "Paie", keys: "payment_completed", phase: "paiement" },
];

export const SIGNUP_INDEX = VISIT_FUNNEL.findIndex((s) => s.id === "signup");

export type VisitRow = VisitStep & { reached: number; stopped: number; ofVisitors: number; ofSignups: number | null; ofPrevious: number; lost: number };

export function visitRows(data: { idx: number; reached: number; stopped: number }[]): VisitRow[] {
  const by = new Map(data.map((d) => [d.idx, d]));
  const reached = VISIT_FUNNEL.map((_, i) => Number(by.get(i + 1)?.reached ?? 0));
  const visitors = reached[0] || 0;
  const signups = reached[SIGNUP_INDEX] || 0;
  return VISIT_FUNNEL.map((s, i) => {
    const prev = i === 0 ? reached[0] : reached[i - 1];
    return {
      ...s,
      reached: reached[i],
      stopped: Number(by.get(i + 1)?.stopped ?? 0),
      ofVisitors: visitors ? (reached[i] / visitors) * 100 : 0,
      ofSignups: i >= SIGNUP_INDEX && signups ? (reached[i] / signups) * 100 : null,
      ofPrevious: prev ? (reached[i] / prev) * 100 : 0,
      lost: i === 0 ? 0 : Math.max(0, prev - reached[i]),
    };
  });
}

/** Green, orange, red: how much of the step before is kept. */
export function keepColor(pctKept: number) {
  if (pctKept >= 85) return { text: "text-emerald-400", bar: "bg-emerald-400", dot: "bg-emerald-400", label: "bon" };
  if (pctKept >= 60) return { text: "text-amber-400", bar: "bg-amber-400", dot: "bg-amber-400", label: "à surveiller" };
  return { text: "text-red-400", bar: "bg-red-400", dot: "bg-red-400", label: "fuite" };
}

export const pct = (n: number) => `${n.toLocaleString("fr-FR", { maximumFractionDigits: n < 10 ? 1 : 0 })} %`;

export const PERIODS = [1, 7, 30, 90];
export const periodLabel = (p: number) => (p === 1 ? "24 h" : `${p} j`);
