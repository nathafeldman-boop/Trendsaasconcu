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
  // The idea step, before the plans. Whoever reaches it gets a variant there.
  idea_reveal: ["hidden", "visible"],
} as const;

export type AbTest = keyof typeof AB_TESTS;

const seen = new Set<string>();
const memory: Partial<Record<AbTest, number>> = {};

/** The variant this visitor already has, or null if they never met the test. */
function savedVariant(test: AbTest): number | null {
  if (memory[test] !== undefined) return memory[test]!;
  try {
    const raw = window.localStorage.getItem(`sf_ab_${test}`);
    const saved = Number(raw);
    if (raw !== null && Number.isInteger(saved) && saved >= 0 && saved < AB_TESTS[test].length) return saved;
  } catch {
    // storage blocked: only this page's memory
  }
  return null;
}

/** The visitor's variant: saved one, or a random pick saved now. */
function pick(test: AbTest): number {
  let chosen = savedVariant(test);
  if (chosen === null) {
    chosen = Math.floor(Math.random() * AB_TESTS[test].length);
    try {
      window.localStorage.setItem(`sf_ab_${test}`, String(chosen));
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

/**
 * The variant already given to this visitor, without giving one or counting
 * an exposure: for later screens that must match what they saw.
 */
export function useSavedVariant(test: AbTest): number | null {
  return useSyncExternalStore(subscribe, () => savedVariant(test), () => null);
}
