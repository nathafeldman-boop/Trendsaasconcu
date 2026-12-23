import { z } from "zod";

// What the AI decides once per idea for the step-by-step guide. The prompts
// themselves are written from it by lib/espace/guide.ts, for free: changing
// an answer rewrites a prompt instantly, without another API call.

export const GuidePlanSchema = z.object({
  name: z.string(),
  pitch: z.string(),
  target: z.string(),
  headline: z.string(),
  subheadline: z.string(),
  cta: z.string(),
  landing_sections: z.array(z.string()),
  style: z.enum(["clair", "sombre", "vivant"]),
  style_why: z.string(),
  accent_color: z.string(),
  login: z.enum(["google", "email"]),
  login_why: z.string(),
  questions_count: z.number(),
  questions_why: z.string(),
  /** Ten, most useful first: the first N are always a complete onboarding. */
  questions: z.array(z.object({ question: z.string(), options: z.array(z.string()), use: z.string() })),
  onboarding_result: z.string(),
  paywall: z.enum(["essai", "direct"]),
  paywall_why: z.string(),
  trial_days: z.number(),
  price: z.number(),
  paywall_benefits: z.array(z.string()),
  first_win: z.string(),
  screens: z.array(z.string()),
  features: z.array(z.object({ name: z.string(), what: z.string(), done_when: z.string() })),
  tables: z.array(z.string()),
});

export type GuidePlan = z.infer<typeof GuidePlanSchema>;

/** builder_progress.guide_plan: the plan and the idea it was made for. */
export const StoredPlanSchema = z.object({ key: z.string(), plan: GuidePlanSchema });
