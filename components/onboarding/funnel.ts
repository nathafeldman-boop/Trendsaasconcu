import type { LucideIcon } from "lucide-react";
import type { Brand } from "@/components/ui/brand-logo";
import type { IllustrationId } from "@/components/onboarding/illustrations";
import { readFoundIdea } from "@/lib/onboarding/found-idea";

// The onboarding funnel as data, in four acts: simple questions about them
// and what they like, the idea found for them and validated (they try the
// product before signing up), their account, then their business: revenue
// goal, how they get paid, their first sale, two yes/no choices, their
// potential, the phone, the generation of their business — and the plans.
// The order follows the funnels that convert best in our market.
//
// Every note must describe something SaaSFounder actually delivers (idea,
// build prompt, launch autopilot, launch checklist, content ideas, AI coach,
// Stripe MRR dashboard, the 48-hour guarantee on /remboursement) — never
// videos made for them or customer numbers we don't have.

export type Answers = Record<string, string | string[] | number | undefined>;

export type Option = {
  id: string;
  label: string;
  detail?: string;
  /** Shown once picked (or always, with `notesVisible`); the step then waits for "Continuer". */
  note?: string;
  icon?: LucideIcon;
  brand?: Brand;
};

type Base = { id: string; condition?: (a: Answers) => boolean };
type Asked = Base & { kicker: string; title: string; help?: string };

export type Step =
  | (Asked & {
      type: "single";
      options: Option[];
      free?: { placeholder: string };
      notesVisible?: boolean;
      afterChoice?: string;
      grid?: boolean;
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
        | "idea"
        | "account"
        | "potential"
        | "phone"
        | "build"
        | "value"
        | "commit"
        | "coachChat"
        | "planBuild"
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
    note: "Faisable en vendant à des pros, à condition de facturer assez pour ne pas avoir besoin de centaines de clients.",
  },
  {
    upTo: 15000,
    word: "Ambitieux",
    note: "Ici, le prix compte plus que le volume : peu de clients qui paient cher, donc un problème qui leur coûte cher.",
  },
  {
    upTo: Infinity,
    word: "Très ambitieux",
    note: "Au-delà d'un produit lancé seul le soir : il faudra de l'acquisition payante ou une équipe. On te montrera les idées qui tiennent ce palier.",
  },
];

/** Questions that pop up over the loading ring; each "oui" adds a revenue source to the projection. */
export const LEVERS = [
  {
    id: "influenceurs",
    question: "Es-tu prêt à engager des influenceurs ?",
    detail: "Des créateurs payés pour parler de ton produit à leur audience.",
    label: "Influenceurs",
    share: [0.2, 0.45] as const,
  },
  {
    id: "clippers",
    question: "Es-tu prêt à engager des clippers ?",
    detail: "Des monteurs payés au clip, qui découpent ton contenu et le diffusent en masse.",
    label: "Clippers",
    share: [0.15, 0.35] as const,
  },
];

export const LOADING_STEPS = [
  "Analyse de tes réponses",
  "Identification de ta niche",
  "Croisement avec les leviers d'acquisition",
  "Assemblage de ta projection",
];

/** "Ce qui te bloque", from their answer to the brake question. */
export const DIAGNOSIS: Record<string, { strong: string; soft: string }> = {
  methode: { strong: "Il te manque la méthode", soft: "et un plan clé en main." },
  concentration: { strong: "Il te manque un plan découpé", soft: "en petites tâches, une à la fois." },
  essaie: { strong: "Ton effort n'est pas au bon endroit,", soft: "il n'est pas insuffisant." },
  debut: { strong: "Il te manque juste le bon départ", soft: "et un chemin clair." },
};
export const DEFAULT_DIAGNOSIS = { strong: "Il te manque un plan clair", soft: "et les bons outils." };

/** Shown on the trust screen (counted up). Must stay a true figure: people who signed up to SaaSFounder. */
export const TRUSTED_COUNT = 9340;

export const STEPS: Step[] = [
  // ───────── Avant le compte : le rêve, la preuve, le parcours, ce qu'est un
  // SaaS, ce qui bloque, le tempérament, le temps, l'objectif, la projection,
  // ce qui bloque vraiment, ce que SaaSFounder fait, puis le compte.
  {
    type: "single",
    id: "dream",
    kicker: "Ce qui te fait avancer",
    title: "Quel est ton rêve ultime ?",
    help: "Celui auquel tu penses vraiment, pas celui qui sonne sérieux.",
    free: { placeholder: "Ex : offrir une maison à ma mère, vivre au soleil…" },
    options: [
      { id: "mille", label: "Faire mes premiers 1 000 €", detail: "la preuve que ça marche", note: "Le premier palier, et le plus important : c'est celui qui prouve que tout le reste est possible." },
      { id: "liberte", label: "Être libre financièrement", detail: "ne plus dépendre d'un salaire", note: "Un abonnement qui tombe chaque mois, c'est exactement ce qui construit cette liberté." },
      { id: "parents", label: "Mettre mes parents à la retraite", detail: "leur rendre tout ce qu'ils m'ont donné", note: "Le plus beau des objectifs. On va construire quelque chose qui rapporte tous les mois pour y arriver." },
      { id: "etudes", label: "Arrêter mes études", detail: "vivre de mon projet plutôt que d'un diplôme", note: "Beaucoup de fondateurs ont commencé exactement comme toi. Ce qui compte, c'est un business qui tourne." },
    ],
  },
  { type: "trust", id: "trust" },
  {
    type: "single",
    id: "experience",
    kicker: "Ton parcours",
    title: "Ça fait combien de temps que tu fais du SaaS ?",
    help: "Aucune réponse ne te disqualifie.",
    options: [
      { id: "jamais", label: "Je n'en ai jamais fait", detail: "je pars de zéro", note: "Pas grave du tout : tu démarres au meilleur moment. Avec l'IA, tu peux lancer ton premier SaaS très rapidement, sans savoir coder." },
      { id: "3mois", label: "Ça fait 3 mois", detail: "je m'y suis mis récemment", note: "Tu n'es plus un novice : tu as déjà pris le rythme. Maintenant, on accélère avec une méthode claire." },
      { id: "1an", label: "Ça fait 1 an", detail: "j'ai déjà quelques essais derrière moi", note: "Tu connais déjà les bases. Ce qui va faire la différence, c'est la méthode et les bons outils." },
      { id: "3ans", label: "3 ans et plus", detail: "je connais le terrain", note: "Tu es loin d'être un débutant : avec ton expérience et nos outils, tu vas aller beaucoup plus vite." },
    ],
  },
  { type: "saas101", id: "saas101" },
  {
    type: "message",
    id: "almost",
    illustration: "target",
    kicker: "On y est presque",
    title: "Encore quelques questions courtes.",
    sub: "Pour finaliser ton plan, on a besoin d'en comprendre un peu plus sur toi et sur ton projet.",
    cta: "Continuer",
  },
  {
    type: "single",
    id: "brake",
    kicker: "Ce qui bloque",
    title: "Qu'est-ce qui t'empêche d'atteindre ton rêve ?",
    help: "La réponse honnête, pas la plus flatteuse.",
    free: { placeholder: "Ex : personne autour de moi ne fait ça…" },
    options: [
      { id: "methode", label: "Le manque de méthode", detail: "je ne sais pas dans quel ordre faire", note: "Tu es sur la bonne voie : la méthode, c'est exactement ce qu'on te donne, étape par étape." },
      { id: "concentration", label: "J'ai du mal à me concentrer", detail: "je pars dans tous les sens", note: "Bonne nouvelle : ton plan sera découpé en petites tâches, une seule à la fois. C'est ce qui marche." },
      { id: "essaie", label: "J'essaie, mais je n'y arrive pas", detail: "je travaille sans résultat", note: "Ce n'est pas l'effort qui manque, c'est l'endroit où le mettre. On va le placer au bon endroit." },
      { id: "debut", label: "Je commence tout juste", detail: "je viens de m'y mettre", note: "La meilleure position : aucune mauvaise habitude à désapprendre, tu pars directement dans le bon sens." },
    ],
  },
  {
    type: "scale",
    id: "persistence",
    kicker: "Ton tempérament",
    title: "Je suis du genre à persévérer.",
    help: "Même quand c'est dur. Réponds honnêtement, personne ne te juge.",
  },
  {
    type: "single",
    id: "hours",
    kicker: "Ton temps",
    title: "Combien de temps tu peux y consacrer par semaine ?",
    options: [
      { id: "low", label: "Moins de 5 h", detail: "le soir, quand tout est calme", note: "Ce n'est pas un problème : l'important n'est pas combien tu travailles, c'est comment. Avec un plan précis, quelques heures suffisent." },
      { id: "mid", label: "5 à 15 h", detail: "un vrai projet à côté", note: "Parfait : c'est largement assez pour lancer ton SaaS et trouver tes premiers clients en quelques semaines." },
      { id: "high", label: "Plus de 15 h", detail: "c'est mon projet principal", note: "Excellent : avec ce rythme et la bonne méthode, tu peux avancer très vite." },
    ],
  },
  {
    type: "slider",
    id: "revenueGoal",
    kicker: "Ton objectif",
    title: "Combien veux-tu gagner par mois d'ici 3 mois ?",
    help: "Glisse le curseur.",
    min: 1000,
    max: 50000,
    stepBy: 500,
    initial: 3000,
  },
  { type: "loading", id: "loading" },
  { type: "projection", id: "projection" },
  { type: "diagnosis", id: "diagnosis" },
  {
    type: "message",
    id: "welcome",
    illustration: "star",
    kicker: "Bienvenue",
    title: "Bienvenue dans SaaSFounder.",
    sub: "Une banque d'idées de SaaS, le prompt exact à coller dans Claude ou Base44, et le plan de tes 30 premiers jours. Rien d'autre.",
    cta: "Suivant",
  },
  {
    type: "message",
    id: "ideaIntro",
    illustration: "bulb",
    kicker: "L'idée",
    title: "Trouver des idées qui cartonnent.",
    sub: "On part de ce qui marche déjà. On cherche ce que leurs clients leur reprochent. Cette faille devient ton angle.",
    cta: "Suivant",
  },
  {
    type: "message",
    id: "ai",
    illustration: "phone",
    kicker: "Le prompt",
    title: "L'IA t'écrit tout. Toi, tu appliques.",
    sub: "Pas besoin de savoir par où commencer : on écrit ton site en entier, prêt de A à Z et optimisé.",
    cta: "Suivant",
  },
  {
    type: "message",
    id: "life",
    illustration: "podium",
    kicker: "L'objectif",
    title: "Change ta vie.",
    sub: "Un SaaS qui tourne, ce sont des revenus qui ne dépendent plus de tes heures à toi.",
    cta: "Continuer",
  },
  // ───────── Le compte.
  { type: "account", id: "account" },
  { type: "beforeAfter", id: "beforeAfter" },
  // ───────── Après le compte : un clic = question suivante, sauf là où une réponse rassure.
  {
    type: "single",
    id: "living",
    kicker: "Ta situation",
    title: "Aujourd'hui, tu gagnes ta vie comment ?",
    free: { placeholder: "Ex : je fais des petits boulots…" },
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
    kicker: "Ton point de départ",
    title: "Tu en es où avec le business ?",
    options: [
      { id: "rien", label: "Je n'ai jamais rien lancé" },
      { id: "abandon", label: "J'ai lancé, puis abandonné" },
      { id: "vendu", label: "J'ai déjà vendu quelque chose" },
      { id: "tourne", label: "J'ai déjà un truc qui tourne" },
    ],
  },
  {
    type: "single",
    id: "frustration",
    kicker: "Ce qui t'énerve",
    title: "Qu'est-ce qui t'énerve le plus dans ta situation ?",
    free: { placeholder: "Ex : je me sens bloqué…" },
    options: [
      { id: "plafond", label: "Mes revenus sont plafonnés", note: "C'est normal de ressentir ça. Un SaaS, c'est justement des revenus qui n'ont pas de plafond : chaque client s'ajoute aux autres." },
      { id: "temps", label: "Je n'ai plus de temps à moi", note: "Tu as raison de vouloir changer ça. Un business qui encaisse chaque mois, c'est du temps que tu récupères." },
      { id: "autres", label: "Je vois des gens réussir", note: "C'est normal de penser ça, et c'est une bonne chose : si eux y arrivent, toi aussi. Il te manquait juste la méthode." },
      { id: "peur", label: "J'ai peur de rater", note: "Tout le monde a peur au début. Avec un plan clair et la garantie 48 h, tu avances sans prendre de risque inutile." },
    ],
  },
  {
    type: "single",
    id: "blocker",
    kicker: "Le vrai blocage",
    title: "Qu'est-ce qui t'a arrêté jusqu'ici ?",
    free: { placeholder: "Ex : je ne savais pas par où commencer…" },
    options: [
      { id: "idees", label: "Trouver les bonnes idées" },
      { id: "produit", label: "Construire le produit" },
      { id: "clients", label: "Trouver les clients" },
      { id: "bout", label: "Aller au bout" },
    ],
  },
  {
    type: "single",
    id: "limits",
    kicker: "Tes limites",
    title: "Qu'est-ce que tu refuses de faire, même pour l'argent ?",
    free: { placeholder: "Ex : démarcher mes proches…" },
    options: [
      { id: "appels", label: "Passer des appels de vente", note: "Pas de souci, c'est tout à fait normal : ton plan est fait pour trouver des clients sans appel." },
      { id: "video", label: "Me montrer en vidéo", note: "Aucun problème : il existe plein de façons de faire du contenu sans te montrer, et ton plan en tient compte." },
      { id: "rien", label: "Rien, je suis prêt à tout", note: "Cette énergie, c'est exactement ce qui fait la différence. On va la mettre au bon endroit." },
    ],
  },
  {
    type: "single",
    id: "today",
    kicker: "Aujourd'hui",
    title: "À quoi t'attends-tu pour aujourd'hui ?",
    options: [
      { id: "vente", label: "Générer une première vente", note: "C'est possible, et c'est exactement le cap qu'on se fixe avec toi : tout va bien se passer." },
      { id: "idee", label: "Trouver mon idée de SaaS gagnante", note: "Bonne nouvelle : on cherche déjà une piste pour toi, à partir de tes réponses." },
      { id: "enligne", label: "Mettre mon premier SaaS en ligne", note: "Faisable aujourd'hui : ton prompt écrit ton site en entier, tu n'as plus qu'à le coller." },
    ],
  },
  {
    type: "single",
    id: "deeper",
    kicker: "La vie derrière l'argent",
    title: "Au fond, tu cherches quoi ?",
    free: { placeholder: "Ex : du temps avec ma famille…" },
    options: [
      { id: "seul", label: "Un business qui tourne tout seul", note: "C'est tout l'intérêt d'un SaaS : il encaisse chaque mois, même quand tu fais autre chose." },
      { id: "quitter", label: "Quitter ma situation actuelle", note: "Tu as raison de viser ça. Un revenu qui tombe chaque mois, c'est ce qui te permettra de partir sereinement." },
      { id: "liberte", label: "Une liberté totale", note: "La liberté de choisir ton temps et ton lieu : c'est exactement ce qu'un SaaS rend possible." },
      { id: "prouver", label: "Prouver que j'en suis capable", note: "Tu l'es. Et ton premier client va te le prouver plus vite que tu ne le penses." },
    ],
  },
  {
    type: "single",
    id: "deadline",
    kicker: "Ton échéance",
    title: "D'ici quand ça doit marcher ?",
    options: [
      { id: "aujourdhui", label: "Aujourd'hui", note: "Ambitieux, et c'est tant mieux : on va tout faire pour que ta première vente tombe vite." },
      { id: "semaine", label: "Dans une semaine", note: "Tout à fait réaliste : une semaine, c'est le temps de lancer ton site et de faire tes premières vidéos." },
      { id: "2semaines", label: "Dans 2 semaines", note: "Un objectif cohérent : tu as le temps de bien faire les choses et d'aller jusqu'à ta première vente." },
      { id: "mois", label: "Dans 1 mois", note: "Très réaliste : en un mois, avec la méthode, tu as tout le temps de lancer et de vendre." },
    ],
  },
  {
    type: "single",
    id: "audience",
    kicker: "Tes clients",
    title: "Tu préfères vendre à qui ?",
    options: [
      { id: "b2c", label: "Aux particuliers", detail: "des personnes, pour leur vie perso (B2C)" },
      { id: "b2b", label: "Aux professionnels", detail: "des entreprises, des artisans, des indépendants (B2B)" },
    ],
  },
  {
    type: "text",
    id: "oneYear",
    kicker: "Récap",
    title: "Décris en une phrase la situation dans laquelle tu veux être dans 1 an.",
    placeholder: "Ex : vivre de mon SaaS et avoir quitté mon job",
    optional: true,
  },
  {
    type: "message",
    id: "cap",
    illustration: "target",
    kicker: "Ton cap",
    title: "Tout à fait réaliste. Et on va le faire avec toi.",
    cta: "Continuer",
  },
  { type: "roadmap", id: "roadmap" },
  { type: "idea", id: "idea" },
  {
    type: "message",
    id: "method",
    illustration: "rocket",
    kicker: "Ce qui te retient",
    title: "Une seule chose te retient : une méthode claire.",
    sub: "Ce n'est pas un problème de temps, de motivation ni de talent. C'est un problème de méthode, et une structure à appliquer.",
    cta: "Voir les formules",
  },
  { type: "commit", id: "commit" },
  { type: "coachChat", id: "coachChat" },
  { type: "planBuild", id: "planBuild" },
  {
    type: "message",
    id: "guarantee",
    illustration: "star",
    kicker: "Notre promesse",
    title: "On a une promesse à te faire.",
    sub: "Si tu ne fais pas tes premiers résultats en 48 heures en appliquant la méthode, on te rembourse intégralement (sous conditions).",
    cta: "J'ai compris",
  },
  { type: "plans", id: "plans" },
];

export function getSequence(answers: Answers) {
  return STEPS.filter((step) => !step.condition || step.condition(answers));
}

export function revenueTier(goal: number) {
  return REVENUE_TIERS.find((tier) => goal <= tier.upTo) ?? REVENUE_TIERS[REVENUE_TIERS.length - 1];
}

/**
 * The potential shown once their business is described: always above their
 * goal (5 000 € → 13 000 €, 50 000 € → 56 000 €), with the customers it
 * takes at their idea's price. A scenario, and labelled so on screen.
 */
export function potential(answers: Answers) {
  const goal = Number(answers.revenueGoal) || 3000;
  const extra = Math.min(9000, Math.max(4000, 8000 - ((goal - 5000) * 2000) / 45000));
  const amount = Math.max(goal + 1000, Math.ceil(Math.min(goal + extra, goal * 2.6) / 1000) * 1000);
  const idea = readFoundIdea(answers);
  const price = Number(answers.price) || idea?.price_per_month || REFERENCE_PRICE;
  return { goal, amount, price, customers: Math.ceil(amount / price), ideaTitle: idea?.title ?? null };
}
