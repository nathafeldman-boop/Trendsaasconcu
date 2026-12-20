// Left alone, the model gives almost everyone the same "safe" idea
// (automatic invoice / quote reminders). These rules and a random angle per
// request push it towards ideas people actually get excited about.

export const IDEA_KIFF_RULES = `L'idée doit donner envie, pas juste être raisonnable :
- On doit avoir envie d'en parler à ses potes : un résultat visible et concret, une cible qu'on comprend en 2 secondes, un petit côté « pourquoi personne ne l'a fait ? ».
- Elle surfe si possible sur ce qui se passe en ce moment (IA, TikTok, créateurs de contenu, Vinted, revente, side business, sport, gaming, études…), dans son univers.
- Elle part d'une niche précise (ex : « les vendeurs Vinted », « les coachs de muscu en ligne », « les salons de tatouage ») plutôt que de « les PME » ou « les freelances » en général.
- INTERDIT (déjà donné à tout le monde, ça ne fait rêver personne) : relance de factures impayées, relance de devis, générateur de factures ou de devis, prise de rendez-vous générique, CRM générique, gestionnaire de tâches, to-do list, outil de prise de notes. Si tu y penses, cherche plus original.`;

// Inspiration only: the model keeps the user's chosen universe first.
const ANGLES = [
  "les vendeurs Vinted et Leboncoin",
  "les créateurs TikTok et Instagram",
  "les coachs sportifs en ligne",
  "les salons de tatouage",
  "les barbiers et coiffeurs",
  "les profs particuliers",
  "les streamers et gamers",
  "les étudiants",
  "les restaurants et food trucks",
  "les photographes",
  "les agents immobiliers",
  "les clubs de sport amateurs",
  "les e-commerçants Shopify",
  "les youtubeurs",
  "les DJ et organisateurs de soirées",
  "les auto-écoles",
  "les esthéticiennes et ongleries",
  "les artisans du bâtiment sur Instagram",
  "les petits influenceurs qui veulent des collabs",
  "les revendeurs de sneakers",
  "les créateurs de formations en ligne",
  "les associations étudiantes",
  "les loueurs Airbnb",
  "les podcasteurs",
  "les musiciens indépendants",
];

const MECHANICS = [
  "l'IA génère le résultat en un clic",
  "un score ou un audit instantané",
  "un tableau de bord qui fait gagner du temps chaque semaine",
  "un générateur de contenu prêt à poster",
  "une page publique que la cible partage",
  "une alerte automatique au bon moment",
  "une comparaison avant / après",
  "un mini-outil gratuit qui donne envie de la version payante",
];

function pick<T>(list: T[]) {
  return list[Math.floor(Math.random() * list.length)];
}

/** A random angle to break the "everyone gets the same idea" pattern. */
export function ideaSpark() {
  return `Piste d'inspiration tirée au hasard (à utiliser seulement si elle colle à son univers et à son profil, sinon trouve mieux) : une idée pour ${pick(ANGLES)}, où ${pick(MECHANICS)}.`;
}
