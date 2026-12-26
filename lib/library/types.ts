import { z } from "zod";

export type LibrarySaas = {
  slug: string;
  name: string;
  url?: string;
  category: string;
  french?: boolean;
  what: string;
  audience: string;
  price?: string;
  /** As published by the source, never estimated. */
  revenue: string;
  when: string;
  source: { label: string; url: string };
  start: string;
  why: string;
  angle: string;
  level: "Facile" | "Moyen" | "Difficile";
  rank: number;
};

// What the model hands over (app/api/competitors) and what builder_progress
// keeps. Links are checked against the pages the web search really returned.
export const CompetitorSchema = z.object({
  name: z.string().min(1),
  url: z.string(),
  what: z.string(),
  audience: z.string(),
  price: z.string().nullable(),
  source_url: z.string().nullable(),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  beat: z.string(),
  threat: z.enum(["fort", "moyen", "faible"]),
});

export const CompetitorsSchema = z.object({
  competitors: z.array(CompetitorSchema),
  gap: z.string(),
  price_advice: z.string(),
  first_move: z.string(),
});

export const StoredCompetitorsSchema = z.object({
  /** The idea it was made for (guideKey). */
  key: z.string(),
  at: z.string(),
  result: CompetitorsSchema,
});

export type Competitor = z.infer<typeof CompetitorSchema>;
export type StoredCompetitors = z.infer<typeof StoredCompetitorsSchema>;
