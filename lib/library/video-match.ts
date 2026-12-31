import type { VideoNiche } from "@/lib/library/video-formats";

/** Lowercase without accents or punctuation, padded so whole words can be searched. */
const plain = (s: string) => ` ${s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;

/** The niches closest to an idea, best first. No AI call: words only. */
export function matchNiches(idea: string, niches: VideoNiche[], limit = 3): VideoNiche[] {
  const text = plain(idea);
  if (text.trim().length < 3) return [];
  return niches
    .map((n) => {
      let score = 0;
      for (const w of n.words) {
        // Longer expressions say more than one word; a trailing * matches the beginning of a word.
        const open = w.endsWith("*");
        const word = plain(open ? w.slice(0, -1) : w);
        const hit = open ? text.includes(word.trimEnd()) : text.includes(word) || text.includes(`${word.trimEnd()}s `);
        if (hit) score += 1 + word.trim().split(" ").length;
      }
      return { n, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.n);
}

/** 1 234 567 → « 1,2 M », 45 300 → « 45 000 ». */
export function shortViews(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(".", ",").replace(",0", "")} M`;
  return `${(Math.round(n / 1000) * 1000).toLocaleString("fr-FR")}`;
}

/** How high a format went in a niche, read on its examples' median views. */
export function potential(examples: { views: number }[]) {
  const v = examples.map((e) => e.views).sort((a, b) => a - b);
  const median = v[Math.floor((v.length - 1) / 2)] ?? 0;
  const level = median >= 3_000_000 ? 4 : median >= 700_000 ? 3 : median >= 150_000 ? 2 : 1;
  return { level, label: ["", "Correct", "Bon", "Fort", "Énorme"][level], min: v[0] ?? 0, max: v[v.length - 1] ?? 0 };
}

/** A hook with the niche's subject in it: « de le budget » becomes « du budget ». */
export function fillHook(hook: string, quoi: string) {
  const line = hook
    .replace("{quoi}", quoi)
    .replace(/\bde les? /g, (m) => (m === "de le " ? "du " : "des "));
  return line[0].toUpperCase() + line.slice(1);
}
