// Where to go next from each member page, in the member's own words: the
// question on their mind, and the page that answers it.

export type Shortcut = { ask: string; go: string; href: string };

/** Opens the coach with the question already written; the member only has to send it. */
export const coachHref = (question: string) => `/espace/coach?q=${encodeURIComponent(question)}`;

const LIBRARY: Shortcut = { ask: "Tu veux une autre idée de SaaS ?", go: "Bibliothèque de SaaS", href: "/espace/bibliotheque" };
const COMPETITORS: Shortcut = { ask: "Qui vend déjà la même chose ?", go: "Tes concurrents", href: "/espace/bibliotheque/concurrents" };
const VIDEOS: Shortcut = { ask: "Quelle vidéo faire pour ton SaaS ?", go: "Vidéos à faire", href: "/espace/bibliotheque/videos" };
const FORMATS: Shortcut = { ask: "Comment refaire une vidéo virale ?", go: "Formats viraux", href: "/espace/formats" };
const AUTOPILOT: Shortcut = { ask: "GitHub, base de données : trop compliqué ?", go: "Pilote auto", href: "/espace/lancement" };
const BUILD: Shortcut = { ask: "Il te reste des étapes à finir ?", go: "Création de SaaS", href: "/espace#guide" };
const REVENUE: Shortcut = { ask: "Combien ton SaaS rapporte ?", go: "Revenus", href: "/espace/revenus" };
const VISITORS: Shortcut = { ask: "Des visites mais pas de ventes ?", go: "Visiteurs", href: "/espace/visiteurs" };
const MARKETING: Shortcut = { ask: "Comment trouver tes premiers clients ?", go: "Marketing", href: "/espace/marketing" };
const SITE: Shortcut = { ask: "Ton site est prêt à recevoir des gens ?", go: "Mon site", href: "/espace/site" };
const CONNECTOR: Shortcut = { ask: "Ton Claude ne connaît pas ton projet ?", go: "Relier mon IA", href: "/espace/connecteur" };
const COACH = "Demander au coach";
const coach = (ask: string, question: string): Shortcut => ({ ask, go: COACH, href: coachHref(question) });

const BUG = "J'ai une erreur sur mon SaaS. Voici ce qui s'affiche : ";

/** Longest path first: the first one the current page starts with wins. */
const PLACES: [path: string, shortcuts: Shortcut[]][] = [
  ["/espace/site", [VISITORS, VIDEOS, CONNECTOR, coach("Ton site ne convainc pas ?", "Regarde mon site et dis-moi quoi améliorer en premier.")]],
  ["/espace/connecteur", [BUILD, SITE, AUTOPILOT, VIDEOS]],
  ["/espace/projets", [BUILD, LIBRARY, REVENUE, MARKETING]],
  ["/espace/bibliotheque/videos", [FORMATS, coach("Tu ne sais pas quoi dire dans ta vidéo ?", "Écris-moi le texte d'une vidéo TikTok de 20 secondes pour mon SaaS."), LIBRARY, MARKETING]],
  ["/espace/bibliotheque/concurrents", [coach("Comment te démarquer ?", "Comment je me démarque de mes concurrents, et à quel prix je me place ?"), LIBRARY, VIDEOS, BUILD]],
  ["/espace/bibliotheque", [COMPETITORS, VIDEOS, coach("Tu hésites entre deux idées ?", "J'hésite entre deux idées de SaaS. Aide-moi à choisir : "), { ask: "Ton idée est choisie ?", go: "Construire ton SaaS", href: "/espace#idee" }]],
  ["/espace/formats", [VIDEOS, coach("Tu ne sais pas quoi dire dans ta vidéo ?", "Écris-moi le texte d'une vidéo TikTok de 20 secondes pour mon SaaS."), { ask: "Ta vidéo est publiée ?", go: "Noter tes vues", href: "/espace/marketing#canal" }, VISITORS]],
  ["/espace/marketing", [VIDEOS, FORMATS, VISITORS, coach("Tes vidéos ne marchent pas ?", "Mes vidéos ne font pas de vues. Voici ce que j'ai publié : ")]],
  ["/espace/revenus", [MARKETING, VISITORS, coach("Ton prix est-il le bon ?", "Mon prix est-il bien choisi ?"), BUILD]],
  ["/espace/visiteurs", [SITE, coach("Tu ne sais pas quoi corriger ?", "Des visiteurs viennent sur mon site mais ne paient pas. Qu'est-ce que je corrige en premier ? Mes chiffres : "), VIDEOS, REVENUE]],
  ["/espace/lancement", [coach("Un message d'erreur ?", BUG), SITE, BUILD, CONNECTOR]],
  ["/espace", [coach("Une erreur sur ton SaaS ?", BUG), AUTOPILOT, CONNECTOR, SITE, COMPETITORS, VIDEOS]],
];

export function shortcutsFor(path: string, hasCoach = true): Shortcut[] {
  // The coach has its own ideas on screen, and the message box sits at the bottom.
  if (path.startsWith("/espace/coach")) return [];
  const items = PLACES.find(([p]) => path === p || path.startsWith(`${p}/`))?.[1] ?? [];
  // Without the coach, only real problems go to the team; what the AI would write isn't promised.
  return hasCoach ? items : items.flatMap((s) => (s.go !== COACH ? [s] : s.ask.includes("rreur") ? [{ ...s, go: "Nous écrire" }] : []));
}
