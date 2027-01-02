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
  /** Centered card shown on whatever page the user is on (no navigation). */
  anywhere?: boolean;
  /** The label of the last step's button. */
  finish?: string;
};

const PROMPT = '[data-tour="build-prompt"], #guide';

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
    body: "Tous tes prompts seront écrits pour cet outil. Pas sûr ? Prends Lovable : gratuit pour commencer, rien à installer, et ton site apparaît sous tes yeux.",
  },
  {
    id: "why-prompt",
    path: "/espace",
    chapter: "Création",
    title: "Le prompt, c'est ce qui fait tout.",
    body: "Parler à l'IA sans bon prompt, ça ne sert strictement à rien : elle part dans tous les sens, tu recommences dix fois et tu brûles tes crédits pour rien. Un prompt complet lui dit exactement quoi construire, dans quel ordre et avec quels outils. C'est indispensable, et c'est ce que SaaSFounder écrit pour toi :",
    list: [
      "Ton idée, ta cible et ton prix, déjà dedans.",
      "Les pages, la base de données, les paiements et la mise en ligne, étape par étape.",
      "Une consigne pour que l'IA t'explique tout et attende ton feu vert.",
      "Résultat : moins d'essais ratés, beaucoup moins de crédits dépensés.",
    ],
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
    title: "On prépare ton plan.",
    body: "L'IA étudie ton idée : les questions de ton onboarding, essai gratuit ou paiement direct, les fonctionnalités à faire en premier. Moins d'une minute, on continue la visite pendant ce temps.",
  },
  {
    id: "stages",
    path: "/espace",
    target: '[data-tour="stages"]',
    chapter: "Création",
    title: "Ta route.",
    body: "Ton idée, ton outil, le front-end (ce que tes clients voient), le back-end (ce qui le fait tourner), puis le lancement. Chaque partie finie passe au vert. Touche une étape pour y aller direct.",
  },
  {
    id: "recs",
    path: "/espace",
    target: '[data-tour="recs"]',
    chapter: "Création",
    title: "Que faire maintenant.",
    body: "Une seule chose à la fois. Cette carte te dit toujours quoi faire, et comment. Perdu ? Reviens ici.",
  },
  {
    id: "guides",
    path: "/espace",
    target: "#guide",
    chapter: "Création",
    title: "Chaque étape a son guide.",
    body: "Une question quand il y a un choix à faire, avec notre conseil pour ton SaaS, puis un prompt prêt à coller. Pour les clés, tu as le lien direct vers la bonne page. Tu coches, on passe à la suite.",
  },
  {
    id: "prompt-ready",
    path: "/espace",
    target: PROMPT,
    chapter: "Création",
    title: "Ton premier prompt est prêt.",
    body: "Copie-le en entier, colle-le dans {tool} et regarde le résultat avant de cocher. Une étape à la fois : c'est ce qui t'évite de gaspiller tes crédits. Ton plan est encore en cours ? Il apparaît ici dans quelques secondes.",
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
    id: "formats",
    path: "/espace/marketing",
    target: '[data-tour="formats"]',
    chapter: "Marketing · Formats viraux",
    title: "Copie les vidéos qui cartonnent.",
    body: "Choisis un format viral : on te le décortique seconde par seconde (hook, texte, rythme, appel à l'action). Tourne ta version, clique sur Comparer : tu as ton score de fidélité et ce qu'il faut couper, à la seconde près.",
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
    id: "habit",
    path: "/espace",
    anywhere: true,
    chapter: "Le bon rythme",
    title: "20 minutes par jour suffisent.",
    body: "Ceux qui lancent leur SaaS ne codent pas des nuits entières : ils avancent un peu chaque jour. Une étape cochée par jour, et ton site est en ligne avant la fin de la semaine.",
    list: [
      "Une seule étape à la fois : n'ouvre pas tout en même temps.",
      "Un message d'erreur ? Copie-le tel quel au coach, avec une capture.",
      "Dès que ton site est en ligne, poste ta première vidéo : ce sont tes premiers clients.",
    ],
  },
  {
    id: "end",
    path: "/espace",
    anywhere: true,
    chapter: "À toi",
    title: "À toi de jouer.",
    body: "Ton plan pour aujourd'hui :",
    list: [
      "Ouvre l'étape 1, la landing page, et copie son prompt.",
      "Colle-le dans {tool} et laisse-le construire.",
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
    title: "Ton nouveau plan.",
    body: "Il se prépare pour ta nouvelle idée. Ouvre un nouveau projet dans {tool} (pas l'ancien !) et colle le premier prompt dedans.",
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
