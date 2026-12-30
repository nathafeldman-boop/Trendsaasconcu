import type { IllustrationId } from "@/components/onboarding/illustrations";

// The onboarding funnel as data, screen for screen the TrendSaaS one (with its
// maker's agreement): same screens, same order, same answers. Only what would
// be untrue for SaaSFounder is worded differently (no videos made for them,
// no borrowed customers or figures). Don't add a screen of our own here.

export type Answers = Record<string, string | string[] | number | undefined>;

export type Option = {
  id: string;
  label: string;
  /** Always shown under the label. */
  detail?: string;
  /** The reaction, shown once picked; the step then waits for "Continuer". */
  note?: string;
};

type Base = { id: string; condition?: (a: Answers) => boolean };
type Asked = Base & { kicker: string; title: string };

export type Step =
  | (Asked & {
      type: "single";
      options: Option[];
      free?: { placeholder: string };
      /** The same reaction whatever the answer. */
      afterChoice?: string;
      /** Waits for "Continuer" even without a reaction. */
      confirm?: boolean;
    })
  | (Asked & { type: "multi"; options: Option[]; free?: { placeholder: string } })
  | (Asked & { type: "scale" })
  | (Asked & { type: "slider"; min: number; max: number; stepBy: number; initial: number })
  | (Asked & { type: "text"; placeholder: string; optional?: boolean })
  | (Asked & { type: "url"; placeholder: string })
  | (Base & {
      type: "message";
      kicker: string;
      title: string;
      sub?: string;
      cta: string;
      illustration?: IllustrationId;
    })
  | (Base & {
      type:
        | "saas101"
        | "trust"
        | "roadmap"
        | "beforeAfter"
        | "analysis"
        | "projection"
        | "diagnosis"
        | "loading"
        | "cap"
        | "account"
        | "commit"
        | "guarantee"
        | "plans";
    });

/**
 * Price used to turn a revenue goal into a number of customers, until the
 * onboarding has found their idea (then its price is used). A division,
 * not a promise.
 */
export const REFERENCE_PRICE = 49;

export const REVENUE_TIERS = [
  {
    upTo: 2500,
    word: "Réaliste",
    note: "C'est le palier qu'un premier SaaS atteint le plus souvent. Rien de spectaculaire, et c'est pour ça qu'il est atteignable.",
  },
  {
    upTo: 6000,
    word: "Accessible",
    note: "Atteignable sur un marché de pros, à condition de vendre assez cher pour ne pas avoir besoin de centaines de clients.",
  },
  {
    upTo: 15000,
    word: "Ambitieux",
    note: "À ce niveau, le prix compte plus que le volume : il te faut peu de clients qui paient beaucoup, donc un problème qui coûte cher à ceux qui l'ont.",
  },
  {
    upTo: Infinity,
    word: "Très ambitieux",
    note: "On sort du produit qu'on lance seul le soir : ça demande de l'acquisition payante ou une équipe. On te donnera les idées les plus solides pour viser ce palier.",
  },
];

/** Questions that pop up over the loading ring; each "oui" adds a revenue source to the projection. */
export const LEVERS = [
  {
    id: "influenceurs",
    question: "Es-tu prêt à engager des influenceurs ?",
    detail: "Des créateurs payés pour parler de ton produit à leur audience.",
    label: "Influenceurs",
    /** What it adds, as a share of the product's own revenue. */
    adds: [0.3, 0.8] as const,
  },
  {
    id: "clippers",
    question: "Es-tu prêt à engager des clippers ?",
    detail: "Des monteurs payés au clip, qui découpent ton contenu et le diffusent en masse.",
    label: "Clippers",
    adds: [0.2, 0.6] as const,
  },
];

export const LOADING_STEPS = [
  "Analyse de tes réponses",
  "Identification de ta niche",
  "Croisement avec les leviers d'acquisition",
  "Assemblage de ta projection",
];

/** Shown on the trust screen (counted up). Must stay a true figure: people who signed up to SaaSFounder. */
export const TRUSTED_COUNT = 9340;

/** Never made a SaaS: no income, networks or site to ask about. */
const isBeginner = (a: Answers) => a.experience === "jamais" || a.experience === undefined;
const hasSite = (a: Answers) => !isBeginner(a) && a.site === "oui";

export const STEPS: Step[] = [
  // ───────── Avant le compte.
  {
    type: "single",
    id: "dream",
    kicker: "Ce qui te fait avancer",
    title: "Quel est ton rêve ultime ?",
    free: { placeholder: "Ex : offrir une maison à ma mère, partir vivre ailleurs…" },
    options: [
      { id: "mille", label: "Faire mes premiers 1 000 €" },
      { id: "liberte", label: "Être libre financièrement" },
      { id: "parents", label: "Mettre mes parents à la retraite" },
      { id: "travail", label: "Quitter mon travail" },
      { id: "etudes", label: "Arrêter les études" },
    ],
  },
  { type: "trust", id: "trust" },
  {
    type: "single",
    id: "experience",
    kicker: "Ton parcours",
    title: "Depuis combien de temps tu fais du SaaS ?",
    options: [
      { id: "jamais", label: "Je n'en ai jamais fait", note: "Tu démarres au meilleur moment. La plupart des créateurs qui percent ont commencé exactement comme toi." },
      { id: "moins1an", label: "Depuis moins d'un an", note: "Tu as déjà pris le rythme. C'est maintenant que la méthode fait toute la différence." },
      { id: "1a3ans", label: "Entre 1 et 3 ans", note: "Tu as posé les bases. Maintenant, c'est une question de méthode, pas de motivation." },
      { id: "plus3ans", label: "Plus de 3 ans", note: "Ton expérience est un vrai atout. Il te manque juste le bon système pour en tirer profit." },
    ],
  },
  { type: "saas101", id: "saas101", condition: isBeginner },
  // Quatre écrans pour ceux qui en ont déjà fait : revenus, réseaux, site, analyse.
  {
    type: "single",
    id: "currentIncome",
    condition: (a) => !isBeginner(a),
    kicker: "Où tu en es",
    title: "Quels sont tes revenus mensuels ?",
    options: [
      { id: "rien", label: "Rien pour l'instant", note: "Pas de souci, nous sommes là pour ça. C'est justement là que la méthode change tout." },
      { id: "100-1000", label: "100 – 1 000 € par mois", note: "C'est un démarrage solide : tu as déjà prouvé que des gens payaient. Il reste à le rendre régulier." },
      { id: "1000-5000", label: "1 000 – 5 000 € par mois", note: "Tu fais partie des créateurs qui commencent à exploser. Reste à transformer ton SaaS en machine à cash." },
      { id: "5000", label: "Plus de 5 000 € par mois", note: "À ce niveau, ce qui te freine n'est plus le produit : c'est le système qui va autour. C'est précisément ce qu'on va construire." },
    ],
  },
  {
    type: "single",
    id: "platforms",
    condition: (a) => !isBeginner(a),
    kicker: "Ta présence",
    title: "Tu postes sur combien de plateformes ?",
    options: [
      { id: "4plus", label: "4 et plus" },
      { id: "3", label: "3" },
      { id: "2", label: "2" },
      { id: "1", label: "1" },
      { id: "aucune", label: "Aucune pour l'instant" },
    ],
  },
  {
    type: "single",
    id: "site",
    condition: (a) => !isBeginner(a),
    kicker: "Ta vitrine",
    title: "As-tu déjà un SaaS en ligne ?",
    confirm: true,
    options: [
      { id: "oui", label: "Oui" },
      { id: "non", label: "Pas encore" },
    ],
  },
  { type: "url", id: "siteUrl", condition: hasSite, kicker: "Ton site", title: "Donne-nous son adresse.", placeholder: "monsite.fr" },
  { type: "analysis", id: "analysis", condition: hasSite },
  {
    type: "message",
    id: "almost",
    kicker: "On y est presque",
    title: "Pour finaliser ton plan, aide-moi à mieux comprendre ton projet avec les SaaS avec quelques questions courtes.",
    cta: "Continuer",
  },
  {
    type: "single",
    id: "brake",
    kicker: "Ce qui bloque",
    title: "Qu'est-ce qui t'empêche d'atteindre ce rêve ?",
    free: { placeholder: "Ex : je n'ai personne autour de moi qui fait ça…" },
    options: [
      { id: "methode", label: "Le manque de méthode", note: "C'est précisément ce qu'on est là pour te donner. Une méthode s'apprend en quelques jours — la motivation, elle, ne s'achète pas." },
      { id: "concentration", label: "J'ai du mal à me concentrer", note: "Alors ton plan sera découpé en tâches courtes, avec une seule chose à faire à la fois. C'est ce qui marche quand on s'éparpille." },
      { id: "essaie", label: "J'essaie, mais je n'y arrive pas", note: "Essayer sans méthode, c'est creuser au hasard. Ce n'est pas l'effort qui te manque : c'est l'endroit où le mettre." },
      { id: "debut", label: "Je commence tout juste", note: "Tu es sur la bonne voie." },
    ],
  },
  { type: "scale", id: "persistence", kicker: "Ton tempérament", title: "Je suis du genre à persévérer même quand c'est dur." },
  {
    type: "single",
    id: "hours",
    kicker: "Ton carburant",
    title: "Tu peux y consacrer combien d'heures par semaine ?",
    afterChoice:
      "15 minutes ou plusieurs heures, ce n'est pas la quantité qui décide. C'est ce que tu fais pendant ce temps. Et c'est exactement là-dessus qu'on va t'aider.",
    options: [
      { id: "low", label: "Moins de 5 h" },
      { id: "mid", label: "5 à 15 h" },
      { id: "high", label: "Plus de 15 h" },
    ],
  },
  {
    type: "slider",
    id: "revenueGoal",
    kicker: "Ton objectif",
    title: "Combien de revenu tu veux atteindre dans 3 mois ?",
    min: 1000,
    max: 50000,
    stepBy: 500,
    initial: 3000,
  },
  { type: "loading", id: "loading" },
  { type: "projection", id: "projection" },
  { type: "diagnosis", id: "diagnosis", condition: (a) => isBeginner(a) || a.site === "non" || a.currentIncome === "rien" },
  {
    type: "message",
    id: "welcome",
    illustration: "star",
    kicker: "Bienvenue",
    title: "Bienvenue dans SaaSFounder.",
    sub: "Une banque d'idées de SaaS sourcées, le prompt exact à coller dans Claude, et le plan des 30 premiers jours. Rien d'autre.",
    cta: "Suivant",
  },
  {
    type: "message",
    id: "ideaIntro",
    illustration: "bulb",
    kicker: "L'idée",
    title: "Trouve les idées qui cartonnent.",
    sub: "On part de SaaS qui marchent déjà et on cherche ce que leurs clients leur reprochent. Cette faille devient ton angle.",
    cta: "Suivant",
  },
  {
    type: "message",
    id: "ai",
    illustration: "phone",
    kicker: "Le prompt",
    title: "L'IA t'écrit tout. Toi, tu appliques.",
    sub: "Pas besoin de savoir par où commencer : on t'écrit ton site entier, prêt de A à Z et optimisé.",
    cta: "Suivant",
  },
  {
    type: "message",
    id: "life",
    illustration: "podium",
    kicker: "L'objectif",
    title: "Change ta vie.",
    sub: "Un SaaS qui tourne, ce sont des revenus qui ne dépendent plus de tes heures. À toi maintenant.",
    cta: "Continuer",
  },
  // ───────── Le compte.
  { type: "account", id: "account" },
  // ───────── Après le compte.
  { type: "beforeAfter", id: "beforeAfter" },
  {
    type: "single",
    id: "living",
    kicker: "Ta situation",
    title: "Aujourd'hui, tu gagnes ta vie comment ?",
    free: { placeholder: "Ex : en congé parental, retraité, intérimaire…" },
    options: [
      { id: "salarie", label: "Je suis salarié" },
      { id: "independant", label: "Je suis indépendant" },
      { id: "etudiant", label: "Je suis étudiant" },
      { id: "entre", label: "Je suis entre deux choses" },
      { id: "activite", label: "J'ai déjà une activité" },
    ],
  },
  {
    type: "single",
    id: "stage",
    kicker: "Ton passif",
    title: "Tu en es où avec le business en ligne ?",
    options: [
      { id: "rien", label: "Je n'ai jamais rien lancé" },
      { id: "abandon", label: "J'ai lancé, puis abandonné" },
      { id: "vendu", label: "J'ai déjà vendu quelque chose" },
      { id: "tourne", label: "J'ai déjà un truc qui tourne" },
    ],
  },
  {
    type: "multi",
    id: "frustration",
    kicker: "Ce qui pique",
    title: "Qu'est-ce qui t'énerve le plus dans ta situation ?",
    free: { placeholder: "Ex : je n'apprends plus rien…" },
    options: [
      { id: "plafond", label: "Mes revenus sont plafonnés", note: "Pas d'inquiétude : tout est fait pour que tu génères tes premiers revenus le plus vite possible, avec un produit qui rapporte même quand tu ne travailles pas." },
      { id: "temps", label: "Je n'ai plus de temps à moi", note: "C'est pris en compte : on écrit ton site et les scripts de tes vidéos à ta place. Ton rôle tient en quelques minutes par jour." },
      { id: "autres", label: "Je vois des gens réussir", note: "Ils ne sont pas plus doués que toi. Ce qui leur manquait moins qu'à toi, c'est la méthode — et c'est exactement ce qu'on te donne." },
      { id: "peur", label: "J'ai peur de rater le moment", note: "Tu es au bon endroit au bon moment : ton site et ton plan sortent aujourd'hui, pas dans six mois." },
      { id: "argent", label: "J'ai des problèmes d'argent", note: "Beaucoup de gens sont dans ton cas. On te guide étape par étape, une chose à la fois, avec un plan clair." },
    ],
  },
  {
    type: "single",
    id: "blocker",
    kicker: "Le vrai blocage",
    title: "Qu'est-ce qui t'a arrêté jusqu'ici ?",
    free: { placeholder: "Ex : je n'ose pas en parler autour de moi…" },
    options: [
      { id: "idees", label: "Trouver la bonne idée" },
      { id: "produit", label: "Construire le produit" },
      { id: "clients", label: "Trouver des clients" },
      { id: "bout", label: "Aller au bout" },
    ],
  },
  {
    type: "multi",
    id: "limits",
    kicker: "Tes limites",
    title: "Qu'est-ce que tu refuses de faire, même pour de l'argent ?",
    free: { placeholder: "Ex : gérer de la comptabilité, encadrer des gens…" },
    options: [
      { id: "appels", label: "Passer des appels de vente", note: "Il n'y en a aucun. Tout se vend depuis ton site : la personne arrive, comprend, paie. Tu n'as ni à te montrer, ni à parler à qui que ce soit." },
      { id: "video", label: "Me montrer en vidéo", note: "Pas d'inquiétude : on te donne des formats et des scripts sans visage à l'écran. Aucune caméra à allumer." },
      { id: "rien", label: "Rien, je suis prêt à tout" },
    ],
  },
  {
    type: "single",
    id: "today",
    kicker: "Ton objectif",
    title: "À quoi t'attends-tu pour aujourd'hui ?",
    options: [
      { id: "vente", label: "Générer mes premières ventes", note: "C'est très réaliste avec les bonnes méthodes. Et ce sont exactement celles qu'on te donne." },
      { id: "idee", label: "Trouver mon idée de SaaS gagnante" },
      { id: "enligne", label: "Mettre mon premier SaaS en ligne" },
    ],
  },
  {
    type: "single",
    id: "deeper",
    kicker: "La vie derrière l'argent",
    title: "Et au fond, tu cherches quoi ?",
    free: { placeholder: "Ex : pouvoir m'occuper de mes parents…" },
    options: [
      { id: "seul", label: "Un business qui tourne en auto", note: "C'est notre travail : t'aider à créer un site qui tourne automatiquement, sans ton intervention." },
      { id: "quitter", label: "Quitter ma situation actuelle", note: "On vise donc le chemin le plus court vers un revenu qui remplace ton salaire : peu de clients, qui paient bien." },
      { id: "liberte", label: "Une liberté totale", note: "Ton produit se vendra par écrit et s'utilisera seul : rien qui t'oblige à être quelque part à une heure précise." },
      { id: "prouver", label: "Me prouver que j'en suis capable", note: "On va droit au but : le premier euro encaissé par un inconnu. C'est la seule preuve qui compte." },
    ],
  },
  {
    type: "single",
    id: "deadline",
    kicker: "Ton horloge",
    title: "D'ici quand ça doit marcher ?",
    options: [
      { id: "aujourdhui", label: "Aujourd'hui", note: "C'est ambitieux, et tu peux commencer tout de suite : le prompt sort le site, les vidéos partent dans la foulée. Ton plan sera calé sur ce rythme." },
      { id: "semaine", label: "1 semaine" },
      { id: "2semaines", label: "2 semaines" },
      { id: "mois", label: "1 mois" },
    ],
  },
  {
    type: "single",
    id: "audience",
    kicker: "Tes futurs clients",
    title: "Tu préfères vendre à qui ?",
    options: [
      { id: "b2b", label: "Des professionnels", detail: "Gros paiements, peu de clients : jusqu'à 2 000 € par mois et par client. Quelques-uns suffisent." },
      { id: "b2c", label: "Des particuliers", detail: "Petits paiements, mais en énorme quantité : autour de 49 € par mois et par client. Il en faut beaucoup, et c'est le contenu qui les amène." },
    ],
  },
  {
    type: "text",
    id: "oneYear",
    kicker: "Tes mots",
    title: "Décris en une phrase la situation où tu veux être dans un an.",
    placeholder: "Ex : je veux 2 000 € par mois qui tombent sans que je sois devant l'écran, pour ne plus dépendre de mon employeur.",
    optional: true,
  },
  { type: "cap", id: "cap" },
  { type: "roadmap", id: "roadmap" },
  {
    type: "message",
    id: "method",
    kicker: "Ce qui te sépare de tout ça",
    title: "La seule chose qui te retient, c'est une méthode claire et une structure à appliquer.",
    sub: "Pas plus de motivation, pas plus de temps, pas plus de talent. Une méthode.",
    cta: "Voir les formules",
  },
  { type: "commit", id: "commit" },
  { type: "guarantee", id: "guarantee" },
  { type: "plans", id: "plans" },
];

export function getSequence(answers: Answers) {
  return STEPS.filter((step) => !step.condition || step.condition(answers));
}

export function revenueTier(goal: number) {
  return REVENUE_TIERS.find((tier) => goal <= tier.upTo) ?? REVENUE_TIERS[REVENUE_TIERS.length - 1];
}

/**
 * Their goal, split by where the revenue would come from (their product, plus
 * each lever they said yes to) and turned into customers. The range is their
 * goal give or take 12 %: a scenario, never presented as a forecast.
 */
export function projection(answers: Answers) {
  const goal = Number(answers.revenueGoal) || 3000;
  const round = (n: number) => Math.max(100, Math.round(n / 100) * 100);
  const raw = [
    { id: "produit", label: "Ton produit", low: 0.6, high: 1.4 },
    ...LEVERS.filter((l) => answers[`lever_${l.id}`] === "oui").map((l) => ({ id: l.id, label: l.label, low: l.adds[0], high: l.adds[1] })),
  ];
  const lowUnit = (goal * 0.88) / raw.reduce((sum, s) => sum + s.low, 0);
  const highUnit = (goal * 1.12) / raw.reduce((sum, s) => sum + s.high, 0);
  const sources = raw.map((s) => {
    const low = round(s.low * lowUnit);
    return { ...s, low, high: Math.max(low, round(s.high * highUnit)) };
  });
  const low = sources.reduce((sum, s) => sum + s.low, 0);
  const high = sources.reduce((sum, s) => sum + s.high, 0);
  return { goal, price: REFERENCE_PRICE, sources, low, high, customers: Math.ceil(goal / REFERENCE_PRICE) };
}

/** "Ton point fort" and "Ton point à améliorer", for someone who already has a SaaS online. */
export function diagnose(a: Answers) {
  const strong =
    a.currentIncome === "1000-5000" || a.currentIncome === "5000"
      ? "Tu gagnes déjà de l'argent en ligne : la question n'est plus si tu peux vendre, mais quoi vendre ensuite."
      : a.platforms === "4plus" || a.platforms === "3"
        ? "Tu es présent sur plusieurs plateformes : ta distribution ne dépend pas d'un seul algorithme."
        : a.experience === "plus3ans"
          ? "Trois ans de terrain, c'est un recul que la plupart des gens qui se lancent n'ont pas."
          : "Tu as déjà un SaaS en ligne : le plus dur, publier quelque chose, est derrière toi.";
  const weak =
    a.platforms === "1"
      ? "Tout repose sur une seule plateforme. Le jour où son algorithme change, tout s'arrête d'un coup."
      : a.platforms === "aucune"
        ? "Tu n'as pas encore de canal de distribution à toi. Sans lui, même un bon produit reste invisible."
        : a.currentIncome === "rien"
          ? "Aucun revenu pour l'instant : il te manque le premier euro encaissé, celui qui prouve que quelqu'un paie."
          : "Il te manque un système : tu avances au coup par coup, sans savoir quelle action produit quel résultat.";
  return { strong, weak };
}
