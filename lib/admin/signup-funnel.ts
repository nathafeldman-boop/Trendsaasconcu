// The sign-up → paying funnel, screen by screen (components/onboarding/funnel.ts
// order after the account step, then the pricing page and Stripe).
// A step counts everyone who reached it or anything after it, so people from
// an older onboarding order still flow through; each person "leaves" at the
// furthest step they reached.

export type FunnelStep = { id: string; label: string; keys: string[] };

export const SIGNUP_FUNNEL: FunnelStep[] = [
  { id: "signup", label: "Compte créé", keys: [] },
  { id: "idea", label: "Ton idée de SaaS", keys: ["step:idea"] },
  { id: "payments", label: "Tes paiements", keys: ["step:payments"] },
  { id: "price", label: "Ton prix", keys: ["step:price"] },
  { id: "deadline", label: "Ta première vente", keys: ["step:deadline"] },
  { id: "autoClients", label: "Un business qui tourne seul", keys: ["step:autoClients"] },
  { id: "doneForYou", label: "On le fait à ta place", keys: ["step:doneForYou"] },
  { id: "potential", label: "Ton potentiel", keys: ["step:potential"] },
  { id: "build", label: "Génération de ton business", keys: ["step:build"] },
  { id: "value", label: "Tout ce qui t'attend", keys: ["step:value"] },
  { id: "commit", label: "L'engagement (empreinte)", keys: ["step:commit"] },
  { id: "plans", label: "Page des formules", keys: ["step:plans", "pricing_viewed"] },
  { id: "checkout", label: "Clique sur une formule", keys: ["checkout_clicked", "plan_selected"] },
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
