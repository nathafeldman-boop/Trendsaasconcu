// The second SaaS: sold on top of the plan once the first one is launched.
// Client-safe; the Stripe side is lib/projects/server.ts.

export type ProjectOfferId = "month" | "quarter" | "lifetime";

export const PROJECT_OFFERS: {
  id: ProjectOfferId;
  label: string;
  cents: number;
  price: string;
  period: string;
  recurring: { interval: "month"; interval_count: number } | null;
  note: string;
}[] = [
  { id: "month", label: "1 mois", cents: 1000, price: "10 €", period: "/ mois", recurring: { interval: "month", interval_count: 1 }, note: "Résiliable en un clic" },
  { id: "quarter", label: "3 mois", cents: 2000, price: "20 €", period: "/ 3 mois", recurring: { interval: "month", interval_count: 3 }, note: "Soit 6,67 € par mois" },
  { id: "lifetime", label: "À vie", cents: 4000, price: "40 €", period: "une fois", recurring: null, note: "Un seul paiement" },
];

export const projectOffer = (id: unknown) => PROJECT_OFFERS.find((o) => o.id === id) ?? null;

/** In the metadata of everything Stripe makes for it; never `plan`, which opens the member area. */
export const PROJECT_KIND = "second_project";

export type ProjectsState = {
  /** The second project is paid for. */
  paid: boolean;
  current: 1 | 2;
  /** The current project is launched: its SaaS can no longer be replaced. */
  launched: boolean;
  names: { current: string | null; other: string | null };
};
