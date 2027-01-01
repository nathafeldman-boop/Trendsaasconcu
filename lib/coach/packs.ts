// Extra coach questions, paid once. Client-safe.
// A question costs us about 0.1 cent of Claude, 0.25 at the very worst (long
// thread, screenshot, longest answer). Every pack stays above a 3,000 %
// margin on that worst case: never sell a question under 8 cents.

export type CoachPackId = "p20" | "p50" | "p120";

export const COACH_PACKS: { id: CoachPackId; questions: number; cents: number; price: string; each: string }[] = [
  { id: "p20", questions: 20, cents: 500, price: "5 €", each: "25 centimes la question" },
  { id: "p50", questions: 50, cents: 1000, price: "10 €", each: "20 centimes la question" },
  { id: "p120", questions: 120, cents: 2000, price: "20 €", each: "17 centimes la question" },
];

export const coachPack = (id: unknown) => COACH_PACKS.find((p) => p.id === id) ?? null;

/** In the metadata of what Stripe makes for it; never `plan`, which opens the member area. */
export const COACH_PACK_KIND = "coach_pack";
