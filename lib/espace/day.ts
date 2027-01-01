// "Le point du jour": what we say after the launch and each time a member
// comes back. Plain rules on their own numbers, no AI.

export type DayRow = { day: string; goal: number | null; revenue: number | null; views: number | null; habits: Record<string, boolean> };
export type Moment = "nuit" | "matin" | "apresmidi" | "soir";

export const momentOf = (hour: number): Moment => (hour < 5 || hour >= 22 ? "nuit" : hour < 12 ? "matin" : hour < 18 ? "apresmidi" : "soir");

/** A local date as 2027-01-31, `shift` days away. */
export function dayKey(now: Date, shift = 0) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + shift, 12);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** The day a goal set now is for: launched at 2 a.m., the first day is the one about to start; at 11 p.m., it is tomorrow. */
export const goalDay = (now: Date) => dayKey(now, now.getHours() >= 22 ? 1 : 0);

/** Orders of magnitude, always shown as such: 2 buyers out of 100 visitors, 3 visitors out of 1,000 views. */
const BUY = 0.02;
const COME = 0.003;
const round = (n: number) => {
  const step = n >= 10_000 ? 1000 : n >= 1000 ? 100 : 10;
  return Math.ceil(n / step) * step;
};

export function needed(goal: number, price: number) {
  const clients = Math.ceil(goal / Math.max(1, price));
  return { clients, visitors: round(clients / BUY), views: round(clients / BUY / COME) };
}

/** Which day to ask about now, or null when there is nothing to ask. */
export function dayToAsk(rows: DayRow[], now: Date): { day: string; when: "hier" | "aujourd'hui" } | null {
  const first = rows.reduce<string | null>((a, r) => (!a || r.day < a ? r.day : a), null);
  if (!first) return null;
  const open = (day: string) => day >= first && rows.find((r) => r.day === day)?.revenue == null;
  const evening = now.getHours() >= 18;
  if (evening && open(dayKey(now))) return { day: dayKey(now), when: "aujourd'hui" };
  return open(dayKey(now, -1)) ? { day: dayKey(now, -1), when: "hier" } : null;
}

export type Trend = "first" | "less" | "same" | "more";
export function trendOf(rows: DayRow[], day: string, revenue: number): { trend: Trend; before: DayRow | null } {
  const before = rows.filter((r) => r.day < day && r.revenue != null).sort((a, b) => b.day.localeCompare(a.day))[0] ?? null;
  if (!before) return { trend: "first", before };
  const was = Number(before.revenue);
  return { trend: revenue < was ? "less" : revenue > was ? "more" : "same", before };
}

export const HABITS = [
  { id: "video", ask: "Tu as publié une vidéo ?" },
  { id: "link", ask: "Ton lien est dans ta bio TikTok ?" },
  { id: "replies", ask: "Tu as répondu aux commentaires ?" },
  { id: "messages", ask: "Tu as écrit à des gens qui ont ce problème ?" },
] as const;

/** Why the day went that way, most likely reason first. */
export function reasons(row: Pick<DayRow, "views" | "habits">, trend: Trend, before: DayRow | null): string[] {
  const out: string[] = [];
  const { habits, views } = row;
  const was = before?.views;
  if (trend === "more") {
    if (views != null && was != null && views > was) out.push(`Tes vues ont monté : ${views.toLocaleString("fr-FR")} contre ${was.toLocaleString("fr-FR")}. Plus de gens t'ont vu, plus de gens ont payé.`);
    if (views != null && was != null && views <= was) out.push("Tes vues n'ont pas monté, mais tu vends plus : ton site ou ta vidéo parle mieux à la bonne personne. Ne touche à rien.");
    if (habits.video) out.push("Tu as publié. Refais la même vidéo avec une autre première phrase.");
    if (habits.messages) out.push("Tes messages ont sûrement aidé : écris au même type de personnes aujourd'hui.");
    if (habits.replies) out.push("Répondre aux commentaires relance la vidéo. Continue.");
    if (!out.length) out.push("Difficile à dire sans tes vues. Note-les demain, on comparera.");
    return out.slice(0, 3);
  }
  if (!habits.video) out.push("Tu n'as pas publié : sans vidéo, personne ne découvre ton SaaS. C'est la priorité.");
  if (!habits.link) out.push("Ton lien n'est pas dans ta bio : même les gens intéressés ne peuvent pas acheter.");
  if (trend === "less" && views != null && was != null && views < was) out.push(`Tes vues ont baissé : ${views.toLocaleString("fr-FR")} contre ${was.toLocaleString("fr-FR")}. Reprends le format de ta meilleure vidéo.`);
  if (habits.video && habits.link && (views ?? 0) >= 1000) out.push("Les gens te voient mais n'achètent pas : regarde ta page et ton prix.");
  if (habits.video && (views ?? 0) < 1000) out.push("Ta vidéo a peu tourné. Change la première seconde et la phrase à l'écran, et republie.");
  if (!habits.messages) out.push("Écris à 10 personnes qui ont ce problème : c'est souvent comme ça que viennent les premiers clients.");
  return out.slice(0, 3);
}

export type Todo = { text: string; href?: string };
/** What to do next, in order, from what is still missing. */
export function todos(s: { hasSite: boolean; needsStripe: boolean; hasStats: boolean; habits?: Record<string, boolean> }): Todo[] {
  const list: (Todo | false)[] = [
    !s.hasSite && { text: "Mets le lien de ton site : on vérifie qu'il est prêt", href: "/espace/site" },
    s.needsStripe && { text: "Connecte ton Stripe : on voit si des paiements bloquent", href: "/espace/revenus#connecter-stripe" },
    { text: "Publie une vidéo avec un format qui marche dans ta niche", href: "/espace/bibliotheque/videos" },
    !s.habits?.link && { text: "Mets ton lien dans ta bio TikTok, puis clique dessus pour le tester" },
    { text: "Écris à 10 personnes qui ont ce problème et propose-leur d'essayer" },
    s.hasStats && { text: "Regarde où tes visiteurs partent", href: "/espace/visiteurs" },
  ];
  return list.filter((t): t is Todo => Boolean(t)).slice(0, 4);
}
