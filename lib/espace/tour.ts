// The cinematic tour of the member area: everything goes dark except the
// element being shown, and a caption explains it. Two scripts: the full tour
// for newcomers, and the short path for someone launching a second SaaS.

export const TOUR_EVENTS = {
  open: "sf:tour-open",
  chooseTool: "sf:tour-tool",
  generatePrompt: "sf:tour-generate",
  resetChecklist: "sf:tour-reset-checklist",
} as const;

export const TOUR_STORAGE_KEY = "sf-cinema-tour-v1";

export type TourMode = "full" | "second";

export type TourStep = {
  id: string;
  path: string;
  /** CSS selector of the element to light up; none = centered card. */
  target?: string;
  chapter: string;
  title: string;
  /** `{tool}` becomes the chosen coding tool's name. */
  body: string;
  /** Extra lines shown as a numbered list. */
  list?: string[];
  kind?: "pick-tool" | "generate" | "reset";
  /** The label of the last step's button. */
  finish?: string;
};

const PROMPT = '[data-tour="build-prompt"], #code';

export const FULL_TOUR: TourStep[] = [
  {
    id: "intro",
    path: "/espace",
    chapter: "Bienvenue",
    title: "Bienvenue dans ton espace.",
    body: "En 10 minutes, on fait le tour ensemble et tu repars avec ton prompt prêt à coller. À chaque étape, la zone éclairée reste cliquable : vas-y, touche à tout.",
  },
  {
    id: "tool",
    path: "/espace",
    kind: "pick-tool",
    chapter: "Création",
    title: "Avec quoi tu veux coder ?",
    body: "Ton prompt de build sera écrit pour cet outil. Pas sûr ? Prends Claude Code, c'est celui qu'on conseille.",
  },
  {
    id: "idea",
    path: "/espace",
    target: "#idee",
    chapter: "Création",
    title: "Ton idée est ici.",
    body: "L'idée trouvée pendant ton questionnaire : pour qui, quel problème, combien ils paient. Tu peux la modifier ou demander 3 autres idées à l'IA. Tout l'espace s'adapte à elle.",
  },
  {
    id: "generate",
    path: "/espace",
    target: PROMPT,
    kind: "generate",
    chapter: "Création",
    title: "On écrit ton prompt.",
    body: "Claude écrit un prompt de 600 à 900 mots pour ton idée et pour {tool} : pages, base de données, paiements, mise en ligne. Ça prend 20 à 40 secondes, on continue la visite pendant ce temps.",
  },
  {
    id: "stages",
    path: "/espace",
    target: '[data-tour="stages"]',
    chapter: "Création",
    title: "Ta route en 6 étapes.",
    body: "Idée, code, hébergement, données, paiements, lancement. Chaque étape finie passe au vert. Touche une étape pour y aller direct.",
  },
  {
    id: "recs",
    path: "/espace",
    target: '[data-tour="recs"]',
    chapter: "Création",
    title: "Que faire maintenant.",
    body: "Ces cartes changent avec ton avancement : toujours la prochaine action la plus utile, avec ses étapes et ses prompts.",
  },
  {
    id: "guides",
    path: "/espace",
    target: "#hebergement",
    chapter: "Création",
    title: "Chaque étape a son guide.",
    body: "Hébergement, données, paiements : l'outil conseillé, les étapes une par une et un prompt prêt à coller. Tu coches quand c'est fait.",
  },
  {
    id: "prompt-ready",
    path: "/espace",
    target: PROMPT,
    chapter: "Création",
    title: "Ton prompt est prêt.",
    body: "Copie-le, ouvre {tool}, colle-le et valide le plan qu'il te propose. Il est encore en cours ? Il apparaît ici dans quelques secondes. Pas d'idée choisie ? Choisis-la d'abord, puis « Écrire mon prompt ».",
  },
  {
    id: "coach",
    path: "/espace/coach",
    target: '[data-tour="coach-input"]',
    chapter: "Coach IA",
    title: "Ton coach IA.",
    body: "Raconte-lui tes victoires comme tes galères. Un bug, une erreur, une page blanche : envoie-lui un message, même avec une capture d'écran, et il te répond avec la solution et le prompt à coller.",
  },
  {
    id: "coach-facts",
    path: "/espace/coach",
    target: '[data-tour="coach-facts"]',
    chapter: "Coach IA",
    title: "Il connaît déjà ton projet.",
    body: "Pas besoin de tout réexpliquer : ton idée, ton outil, ton avancement et ton Stripe sont ici, et se mettent à jour tout seuls.",
  },
  {
    id: "marketing",
    path: "/espace/marketing",
    target: '[data-tour="marketing"]',
    chapter: "Marketing",
    title: "Tes premiers clients.",
    body: "Choisis ton canal, puis suis les idées de vidéos qui accrochent et les messages prêts à envoyer à ta cible.",
  },
  {
    id: "autopilot",
    path: "/espace/lancement",
    target: '[data-tour="launch-head"]',
    chapter: "Pilote auto · bêta",
    title: "Bientôt, tu n'auras presque plus rien à faire.",
    body: "Le pilote auto est en bêta. D'ici 1 à 2 semaines, on connecte Claude, ChatGPT et ton outil de code à SaaSFounder : tu donnes tes idées ici, l'agent IA construit, et toi tu dis juste si c'est bon.",
  },
  {
    id: "autopilot-now",
    path: "/espace/lancement",
    target: '[data-tour="launch-steps"]',
    chapter: "Pilote auto · bêta",
    title: "En attendant : 30 min à 2 h.",
    body: "Aujourd'hui, compte 30 minutes à 2 heures de travail en suivant l'onglet Création. Le plus rapide : connecte GitHub et Supabase ici, on crée ton dépôt avec tout le plan et ta base de données.",
  },
  {
    id: "revenue",
    path: "/espace/revenus",
    target: '#connecter-stripe, [data-tour="revenue-kpis"]',
    chapter: "Revenus",
    title: "Tes revenus en direct.",
    body: "Colle ta clé Stripe ici : une clé restreinte, en lecture seule (rk_live_…). Tu vois ton MRR, tes abonnés et des conseils sur ton prix, calculés sur tes vrais chiffres.",
  },
  {
    id: "end",
    path: "/espace",
    chapter: "À toi",
    title: "À toi de jouer.",
    body: "Ton plan pour aujourd'hui :",
    list: [
      "Copie ton prompt et colle-le dans {tool}.",
      "Valide le plan qu'il te propose et laisse-le construire.",
      "Bloqué ? Écris au coach, avec une capture d'écran.",
      "Coche chaque étape : ta route passe au vert.",
    ],
    finish: "Je commence",
  },
];

export const SECOND_SAAS_TOUR: TourStep[] = [
  {
    id: "intro",
    path: "/espace",
    chapter: "Nouveau SaaS",
    title: "Tu lances un deuxième SaaS.",
    body: "Tu connais déjà l'espace, alors voilà le chemin le plus court :",
    list: [
      "Ta nouvelle idée",
      "Ton outil et ton nouveau prompt",
      "Ta checklist à zéro",
      "Un dépôt et une base à part",
      "Un compte Stripe à part",
    ],
  },
  {
    id: "idea",
    path: "/espace",
    target: "#idee",
    chapter: "Étape 1",
    title: "Ta nouvelle idée.",
    body: "Touche « Modifier mon idée » pour écrire la nouvelle, ou demande 3 idées à l'IA. Le prompt, le coach et les recommandations suivent tout seuls.",
  },
  {
    id: "tool",
    path: "/espace",
    kind: "pick-tool",
    chapter: "Étape 2",
    title: "Ton outil pour ce SaaS.",
    body: "Le même que la dernière fois ou un autre : le prompt s'écrit pour lui.",
  },
  {
    id: "generate",
    path: "/espace",
    target: PROMPT,
    kind: "generate",
    chapter: "Étape 2",
    title: "Ton nouveau prompt.",
    body: "Il s'écrit pour ta nouvelle idée. Ouvre un nouveau projet dans {tool} (pas l'ancien !) et colle-le dedans.",
  },
  {
    id: "reset",
    path: "/espace",
    target: '[data-tour="stages"]',
    kind: "reset",
    chapter: "Étape 3",
    title: "Ta checklist à zéro.",
    body: "La checklist suit un SaaS à la fois. Remets-la à zéro pour suivre le nouveau, étape par étape.",
  },
  {
    id: "repo",
    path: "/espace/lancement",
    target: '[data-tour="launch-steps"]',
    chapter: "Étape 4",
    title: "Un dépôt et une base à part.",
    body: "Un projet par SaaS : nouveau dépôt GitHub, nouvelle base Supabase. Ne mélange jamais deux SaaS dans le même projet. La version 100 % automatique arrive dans 1 à 2 semaines.",
  },
  {
    id: "stripe",
    path: "/espace/revenus",
    target: '#connecter-stripe, [data-tour="revenue-kpis"]',
    chapter: "Étape 5",
    title: "Un compte Stripe à part.",
    body: "Crée un nouveau compte dans Stripe (même identifiant, menu des comptes → Nouveau compte). Pour suivre ce SaaS ici, touche « Changer de clé » et colle la clé du nouveau compte.",
  },
  {
    id: "coach",
    path: "/espace/coach",
    target: '[data-tour="coach-input"]',
    chapter: "Le réflexe",
    title: "Préviens ton coach.",
    body: "Écris-lui : « Je lance un deuxième SaaS, voilà l'idée ». Il t'aide sur les deux, et te dit sur lequel mettre ton énergie.",
    finish: "C'est parti",
  },
];

export function tourSteps(mode: TourMode) {
  return mode === "second" ? SECOND_SAAS_TOUR : FULL_TOUR;
}
