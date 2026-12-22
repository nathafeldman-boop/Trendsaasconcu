"use client";

import { useEffect, useSyncExternalStore } from "react";
import { track } from "@/lib/analytics/track";

// A/B tests: each visitor gets one variant per test, kept in localStorage,
// and an "ab_exposure" event { test, variant } once per tab. Results: compare
// signups and payments by variant (events joined on anon_id / user_id).
// The server renders variant 0 (SEO and no-JS); others swap in on mount.

export const AB_TESTS = {
  hero_title: [
    { strong: "Crée ton premier business", soft: "et encaisse tes premiers revenus." },
    { strong: "Lance ton SaaS avec l'IA", soft: "sans savoir coder, en un week-end." },
    { strong: "Ton idée de business en 2 minutes", soft: "et le plan pour encaisser tes premiers euros." },
  ],
  cta_label: ["Créer mon business", "Trouver mon idée gratuitement", "Commencer gratuitement"],
  // The idea step, before the plans: "it's ready, in your space" or "we're onto something".
  idea_teaser: ["ready", "teaser"],
} as const;

export type AbTest = keyof typeof AB_TESTS;

const seen = new Set<string>();
const memory: Partial<Record<AbTest, number>> = {};

/** The visitor's variant: saved one, or a random pick saved now. */
function pick(test: AbTest): number {
  const count = AB_TESTS[test].length;
  const storeKey = `sf_ab_${test}`;
  if (memory[test] !== undefined) return memory[test]!;
  let chosen = -1;
  try {
    const raw = window.localStorage.getItem(storeKey);
    const saved = Number(raw);
    if (raw !== null && Number.isInteger(saved) && saved >= 0 && saved < count) chosen = saved;
  } catch {
    // storage blocked: a fresh pick for this page
  }
  if (chosen < 0) {
    chosen = Math.floor(Math.random() * count);
    try {
      window.localStorage.setItem(storeKey, String(chosen));
    } catch {
      // ignore
    }
  }
  memory[test] = chosen;
  return chosen;
}

const subscribe = () => () => {};

export function useVariant(test: AbTest): number {
  const index = useSyncExternalStore(subscribe, () => pick(test), () => 0);
  useEffect(() => {
    if (seen.has(test)) return;
    seen.add(test);
    track("ab_exposure", { test, variant: pick(test) });
  }, [test]);
  return index;
}
