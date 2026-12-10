// The sign-up → paying funnel, screen by screen (components/onboarding/funnel.ts
// order after the account step, then the pricing page and Stripe).
// A step counts everyone who reached it or anything after it, so people from
// an older onboarding order still flow through; each person "leaves" at the
// furthest step they reached.

export type FunnelStep = { id: string; label: string; keys: string[] };

export const SIGNUP_FUNNEL: FunnelStep[] = [
  { id: "signup", label: "Compte créé", keys: [] },
  { id: "beforeAfter", label: "Avant / après (captures Stripe)", keys: ["step:beforeAfter"] },
  { id: "living", label: "Comment tu gagnes ta vie", keys: ["step:living"] },
  { id: "stage", label: "Où tu en es", keys: ["step:stage"] },
  { id: "frustration", label: "Ta frustration", keys: ["step:frustration"] },
  { id: "blocker", label: "Ce qui bloque", keys: ["step:blocker"] },
  { id: "limits", label: "Tes limites", keys: ["step:limits"] },
  { id: "today", label: "Ce que tu attends aujourd'hui", keys: ["step:today"] },
  { id: "deeper", label: "Ce que tu cherches au fond", keys: ["step:deeper"] },
  { id: "deadline", label: "Ton échéance", keys: ["step:deadline"] },
  { id: "audience", label: "B2C ou B2B", keys: ["step:audience"] },
  { id: "oneYear", label: "Ta situation dans 1 an", keys: ["step:oneYear"] },
  { id: "cap", label: "Ton cap", keys: ["step:cap"] },
  { id: "roadmap", label: "Ta feuille de route", keys: ["step:roadmap"] },
  { id: "idea", label: "Ton idée de SaaS", keys: ["step:idea"] },
  { id: "method", label: "La méthode", keys: ["step:method"] },
  { id: "commit", label: "L'engagement (empreinte)", keys: ["step:commit"] },
  { id: "guarantee", label: "La garantie 48 h", keys: ["step:guarantee"] },
  { id: "plans", label: "Page des formules", keys: ["step:plans", "pricing_viewed"] },
  { id: "checkout", label: "Clique sur une formule", keys: ["checkout_clicked", "plan_selected"] },
  { id: "contract", label: "Signe le contrat (avant Stripe)", keys: ["contract_signed", "last_step_pay"] },
  { id: "stripe", label: "Ouvre la page Stripe", keys: ["terms_accepted"] },
  { id: "paid", label: "Paie", keys: ["payment_completed"] },
];

export type Journey = { user_id: string; email: string | null; first_name: string | null; created_at: string; has_access: boolean; keys: string[] };

export type FunnelRow = FunnelStep & {
  users: number;
  /** % of the accounts created. */
  ofSignups: number;
  /** % of the step before. */
  ofPrevious: number;
  /** People whose furthest step is this one (they left here). */
  leavers: Journey[];
};

export function buildFunnel(journeys: Journey[]): FunnelRow[] {
  const furthest = journeys.map((j) => {
    const have = new Set(j.keys);
    let best = 0;
    SIGNUP_FUNNEL.forEach((s, i) => {
      if (s.keys.some((k) => have.has(k))) best = i;
    });
    return { j, best };
  });
  const total = journeys.length;
  return SIGNUP_FUNNEL.map((s, i) => {
    const users = furthest.filter((f) => f.best >= i).length;
    const prev = i === 0 ? total : furthest.filter((f) => f.best >= i - 1).length;
    return {
      ...s,
      users,
      ofSignups: total ? (users / total) * 100 : 0,
      ofPrevious: prev ? (users / prev) * 100 : 0,
      leavers: i === SIGNUP_FUNNEL.length - 1 ? [] : furthest.filter((f) => f.best === i).map((f) => f.j),
    };
  });
}
