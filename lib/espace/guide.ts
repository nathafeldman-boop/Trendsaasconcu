import type { GuidePlan } from "@/lib/espace/guide-plan";
import { EXPORT_PROMPT, HOSTING_DOMAIN } from "@/lib/hosting/files";
import { parseIdea } from "@/lib/launch/repo-files";

// The step-by-step guide: front-end first, then back-end, one prompt per
// step. Same road as the SaaS we run ourselves (Next.js, Supabase, Stripe,
// Resend, Vercel). Pure functions of the plan and the member's choices.

export const guideKey = (idea: string) => idea.trim().slice(0, 2000);

export type GuideChoices = {
  style: GuidePlan["style"];
  login: GuidePlan["login"];
  questions: number;
  paywall: GuidePlan["paywall"];
  trial: number;
  price: number;
  data: "supabase" | "vps";
  host: "saasfounder" | "vercel" | "hostinger";
};

/** What builder_progress.guide_choices stores: only what the member changed. */
export type StoredChoices = Partial<GuideChoices> & { key?: string };

export type GuideOption = { id: string; label: string; desc: string };

export const STYLES: GuideOption[] = [
  { id: "clair", label: "Clair et net", desc: "Fond clair, beaucoup d'air. Inspire confiance." },
  { id: "sombre", label: "Sombre et premium", desc: "Fond profond, lumière douce. Fait haut de gamme." },
  { id: "vivant", label: "Coloré et vivant", desc: "Une couleur forte, des formes rondes. Donne envie." },
];
export const LOGINS: GuideOption[] = [
  { id: "google", label: "Google + e-mail", desc: "Un clic avec Google, ou un e-mail. Deux réglages de plus à faire." },
  { id: "email", label: "E-mail seulement", desc: "Plus simple à mettre en place. Google s'ajoute plus tard." },
];
export const PAYWALLS: GuideOption[] = [
  { id: "essai", label: "Essai gratuit", desc: "Il entre sa carte, teste, puis l'abonnement démarre." },
  { id: "direct", label: "Paiement direct", desc: "Il paie pour entrer. Aussi appelé hard paywall." },
];
export const DATA: GuideOption[] = [
  { id: "supabase", label: "Supabase", desc: "Base de données et comptes prêts en quelques minutes." },
  { id: "vps", label: "Ton propre serveur", desc: "Tu gères tout, sauvegardes comprises. Pour les habitués." },
];
/** Ours first, once the hosting is open. */
export const BEST_HOST: GuideChoices["host"] = HOSTING_DOMAIN ? "saasfounder" : "vercel";
export const HOSTING: GuideOption[] = [
  ...(HOSTING_DOMAIN ? [{ id: "saasfounder", label: "SaaSFounder", desc: "Compris dans ta formule. Tu déposes ton site ici, il est en ligne." }] : []),
  { id: "vercel", label: "Vercel", desc: "Relié à GitHub : chaque modification se met en ligne seule." },
  { id: "hostinger", label: "Hostinger", desc: "Domaine et serveur au même endroit. Plus de réglages." },
];
export const QUESTION_COUNTS = [3, 5, 7, 10];
export const TRIAL_DAYS = [3, 7, 14];

export type Phase = "front" | "back" | "lancement";
export const PHASES: { id: Phase; label: string; sub: string }[] = [
  { id: "front", label: "Front-end", sub: "Ce que tes clients voient" },
  { id: "back", label: "Back-end", sub: "Ce qui le fait tourner" },
  { id: "lancement", label: "Lancement", sub: "Les premiers clients" },
];

export type StepId =
  | "site"
  | "login"
  | "onboarding"
  | "paywall"
  | "premium"
  | "features"
  | "auth"
  | "deploy"
  | "payment"
  | "emails"
  | "test"
  | "share";

/** `check` is also the label of the launch checklist (coach, admin). */
export const GUIDE_STEPS: { id: StepId; phase: Phase; title: string; sub: string; check: string }[] = [
  { id: "site", phase: "front", title: "La landing page", sub: "La page qui donne envie de s'inscrire.", check: "Ma landing page est créée" },
  { id: "login", phase: "front", title: "La page de connexion", sub: "Créer un compte en dix secondes.", check: "Ma page de connexion est créée" },
  { id: "onboarding", phase: "front", title: "L'onboarding", sub: "Quelques questions, puis un résultat fait pour lui.", check: "Mon onboarding est créé" },
  { id: "paywall", phase: "front", title: "Le paywall", sub: "L'écran où il décide de payer.", check: "Mon paywall est créé" },
  { id: "premium", phase: "front", title: "L'espace premium", sub: "Ce qu'il découvre juste après avoir payé.", check: "Mon espace premium est créé" },
  { id: "features", phase: "front", title: "Les fonctionnalités", sub: "Le cœur du produit, une par une.", check: "Mes fonctionnalités marchent avec des données d'exemple" },
  { id: "auth", phase: "back", title: "Base de données et comptes", sub: "Les vrais comptes, les vraies données.", check: "L'inscription et la connexion fonctionnent" },
  { id: "deploy", phase: "back", title: "La mise en ligne", sub: "Une vraie adresse, avec tes clés au bon endroit.", check: "Mon site est en ligne" },
  { id: "payment", phase: "back", title: "Les paiements", sub: "Stripe encaisse et ouvre l'accès tout seul.", check: "Un paiement test fonctionne de bout en bout" },
  { id: "emails", phase: "back", title: "Les e-mails", sub: "Bienvenue, reçu, mot de passe oublié.", check: "Mes e-mails partent et arrivent" },
  { id: "test", phase: "lancement", title: "Le grand test", sub: "Tout le parcours, comme un inconnu.", check: "J'ai testé le parcours complet, de bout en bout" },
  { id: "share", phase: "lancement", title: "Les 5 premiers avis", sub: "Des gens qui ressemblent à tes clients.", check: "J'ai partagé le lien à 5 personnes" },
];

// ───────────────────────── Plan and choices

/** Used when the AI can't answer: a correct generic plan, built from the idea. */
export function fallbackPlan(ideaText: string): GuidePlan {
  const idea = parseIdea(ideaText);
  const pitch = idea.pitch ?? ideaText.split("\n")[0].slice(0, 200);
  const features = idea.mvp.length ? idea.mvp.slice(0, 5) : ["La fonctionnalité principale", "L'historique", "Les réglages"];
  return {
    name: idea.title,
    pitch,
    target: "les personnes qui vivent ce problème chaque semaine",
    headline: pitch,
    subheadline: "Commence en quelques minutes, sans rien installer.",
    cta: "Commencer",
    landing_sections: ["Le problème, en une phrase", "Le produit en action", "Comment ça marche, en 3 étapes", "Le prix", "Les questions fréquentes"],
    style: "clair",
    style_why: "Un fond clair marche pour presque tous les produits et se lit bien partout.",
    accent_color: "#2563eb",
    login: "google",
    login_why: "Un clic suffit : moins de monde abandonne à cette étape.",
    questions_count: 5,
    questions_why: "Assez pour personnaliser le résultat, assez court pour aller au bout.",
    questions: [
      { question: "Qu'est-ce qui t'amène ?", options: ["Gagner du temps", "Gagner plus", "Être mieux organisé"], use: "Choisir le bénéfice mis en avant" },
      { question: "Tu t'en occupes comment aujourd'hui ?", options: ["À la main", "Avec un tableur", "Avec un autre outil"], use: "Montrer la différence" },
      { question: "Ça te prend combien de temps par semaine ?", options: ["Moins d'1 h", "1 à 3 h", "Plus de 3 h"], use: "Calculer le temps récupérable" },
      { question: "Qu'est-ce qui te bloque le plus ?", options: ["Le temps", "La méthode", "L'argent"], use: "Adapter le message du paywall" },
      { question: "Tu veux un premier résultat quand ?", options: ["Aujourd'hui", "Cette semaine", "Ce mois-ci"], use: "Régler le plan proposé" },
      { question: "Tu es seul ou en équipe ?", options: ["Seul", "2 à 5", "Plus de 5"], use: "Préparer l'espace" },
      { question: "Tu l'utiliseras surtout où ?", options: ["Téléphone", "Ordinateur", "Les deux"], use: "Choisir l'écran d'accueil" },
      { question: "Tu as déjà essayé une solution ?", options: ["Oui, déçu", "Oui, ça va", "Jamais"], use: "Répondre à l'objection" },
      { question: "Combien de temps peux-tu y passer par jour ?", options: ["5 min", "15 min", "30 min"], use: "Doser les tâches" },
      { question: "On te prévient quand il y a du nouveau ?", options: ["Oui", "Seulement l'important", "Non"], use: "Régler les notifications" },
    ],
    onboarding_result: "Un plan personnel avec la première action à faire tout de suite",
    paywall: "essai",
    paywall_why: "Ton client a besoin de l'utiliser quelques jours pour voir ce que ça lui apporte.",
    trial_days: 7,
    price: idea.price ?? 19,
    paywall_benefits: features.slice(0, 4),
    first_win: "Obtenir un premier résultat utile en moins de 3 minutes",
    screens: ["Accueil avec la prochaine action", "La fonctionnalité principale", "Réglages et abonnement"],
    features: features.map((name) => ({ name, what: `${name}, simple et utilisable au téléphone.`, done_when: "Un débutant y arrive sans explication." })),
    tables: ["profiles : le compte et son abonnement", "Une table pour les données de la fonctionnalité principale"],
  };
}

const pick = <T extends string>(value: unknown, options: GuideOption[], fallback: T) =>
  (options.some((o) => o.id === value) ? value : fallback) as T;

/** Recommended choices, overridden by what the member picked for this idea. */
export function resolveChoices(plan: GuidePlan, stored: StoredChoices | null, key: string): GuideChoices {
  const s = stored?.key === key ? stored : {};
  const price = Number(s.price);
  return {
    style: pick(s.style, STYLES, plan.style),
    login: pick(s.login, LOGINS, plan.login),
    questions: QUESTION_COUNTS.includes(Number(s.questions)) ? Number(s.questions) : plan.questions_count,
    paywall: pick(s.paywall, PAYWALLS, plan.paywall),
    trial: TRIAL_DAYS.includes(Number(s.trial)) ? Number(s.trial) : plan.trial_days,
    price: price > 0 && price < 10000 ? price : plan.price,
    data: pick(s.data, DATA, "supabase"),
    host: pick(s.host, HOSTING, BEST_HOST),
  };
}

// ───────────────────────── Keys and links

export type KeyInfo = { name: string; secret: boolean; what: string; url: string };

const VERCEL_ENV = "https://vercel.com/d?to=%2F%5Bteam%5D%2F%5Bproject%5D%2Fsettings%2Fenvironment-variables";
const SUPABASE = "https://supabase.com/dashboard/project/_";

/** Lovable and Replit bring their own database, accounts and hosting. */
export const isAllInOne = (tool: string | null) => tool === "lovable" || tool === "replit";

/** The accounts and keys of a back-end step, each with the exact page to open. */
export function stepKeys(id: StepId, c: GuideChoices, tool: string | null = null): KeyInfo[] {
  if (isAllInOne(tool) && (id === "auth" || id === "deploy")) return [];
  if (id === "auth") {
    if (c.data === "vps") return [{ name: "DATABASE_URL", secret: true, what: "L'adresse de ta base PostgreSQL, sur ton serveur", url: "https://hpanel.hostinger.com" }];
    return [
      { name: "NEXT_PUBLIC_SUPABASE_URL", secret: false, what: "Project URL", url: `${SUPABASE}?showConnect=true` },
      { name: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", secret: false, what: "Publishable key", url: `${SUPABASE}/settings/api-keys` },
      { name: "SUPABASE_SECRET_KEY", secret: true, what: "Secret key", url: `${SUPABASE}/settings/api-keys` },
    ];
  }
  if (id === "deploy" && c.host === "saasfounder") return [];
  if (id === "deploy") return [{ name: "NEXT_PUBLIC_SITE_URL", secret: false, what: "L'adresse de ton site en ligne", url: c.host === "vercel" ? "https://vercel.com/dashboard" : "https://hpanel.hostinger.com" }];
  if (id === "payment")
    return [
      { name: "STRIPE_SECRET_KEY", secret: true, what: "Clé secrète, en mode test", url: "https://dashboard.stripe.com/test/apikeys" },
      { name: "STRIPE_PRICE_ID", secret: false, what: "L'identifiant price_… de ton prix", url: "https://dashboard.stripe.com/test/products" },
      { name: "STRIPE_WEBHOOK_SECRET", secret: true, what: "Le secret whsec_… de ton webhook", url: "https://dashboard.stripe.com/test/webhooks" },
    ];
  if (id === "emails")
    return [
      { name: "RESEND_API_KEY", secret: true, what: "Ta clé d'envoi", url: "https://resend.com/api-keys" },
      { name: "EMAIL_FROM", secret: false, what: "Ton adresse d'envoi, une fois le domaine validé", url: "https://resend.com/domains" },
    ];
  return [];
}

/** Pages worth one tap during a step, besides the keys. */
export function stepLinks(id: StepId, c: GuideChoices, tool: string | null = null): { label: string; url: string }[] {
  if (isAllInOne(tool)) return [];
  if (id === "auth" && c.data === "supabase")
    return [
      { label: "Créer le projet", url: "https://supabase.com/dashboard/new" },
      { label: "Lancer du SQL", url: `${SUPABASE}/sql/new` },
      { label: "Adresse du site", url: `${SUPABASE}/auth/url-configuration` },
      ...(c.login === "google"
        ? [
            { label: "Activer Google", url: `${SUPABASE}/auth/providers` },
            { label: "Identifiants Google", url: "https://console.cloud.google.com/apis/credentials" },
          ]
        : []),
    ];
  if (id === "deploy" && c.host === "saasfounder") return [{ label: "Mettre mon site en ligne", url: "https://www.saasfounder.eu/espace/site" }];
  if (id === "deploy")
    return c.host === "vercel"
      ? [
          { label: "Créer le dépôt GitHub", url: "https://github.com/new" },
          { label: "Importer sur Vercel", url: "https://vercel.com/new" },
          { label: "Coller les clés", url: VERCEL_ENV },
        ]
      : [
          { label: "Créer le dépôt GitHub", url: "https://github.com/new" },
          { label: "Ouvrir Hostinger", url: "https://hpanel.hostinger.com" },
        ];
  if ((id === "payment" || id === "emails") && c.host === "saasfounder") return [{ label: "Coller les clés dans Supabase", url: `${SUPABASE}/functions/secrets` }];
  if (id === "payment" || id === "emails") return c.host === "vercel" ? [{ label: "Coller les clés dans Vercel", url: VERCEL_ENV }] : [{ label: "Ouvrir Hostinger", url: "https://hpanel.hostinger.com" }];
  return [];
}

/** Where « Copier et ouvrir » lands, for each coding tool. */
export const TOOL_CHAT: Record<string, string> = {
  claude: "https://claude.ai/code",
  chatgpt: "https://chatgpt.com",
  replit: "https://replit.com",
  lovable: "https://lovable.dev",
};

// ───────────────────────── Prompts

const list = (items: string[]) => items.map((i) => `- ${i}`).join("\n");
const euros = (n: number) => `${n.toLocaleString("fr-FR")} €`;

const STYLE_BRIEF: Record<GuideChoices["style"], string> = {
  clair: "fond clair légèrement teinté, texte presque noir, beaucoup d'espace, ombres très douces",
  sombre: "fond sombre et profond (jamais noir pur), texte clair, halos lumineux discrets, reliefs fins",
  vivant: "fond clair, une couleur forte bien assumée, formes arrondies, petites animations joyeuses",
};

type Ctx = { plan: GuidePlan; c: GuideChoices; idea: string; tool: string | null };

function intro({ plan, tool, idea }: Ctx, first = false) {
  const browser = tool === "replit" || tool === "lovable";
  return `# Le projet
${plan.name} : ${plan.pitch}
Pour qui : ${plan.target}
${
  first
    ? `
L'idée complète, telle que je l'ai écrite :
${guideKey(idea)}

# La base technique
${browser ? "Utilise la stack par défaut de ton environnement, en TypeScript." : "Next.js (App Router), TypeScript et Tailwind CSS, dans ce dossier."} On avance étape par étape : d'abord toute l'interface avec des données d'exemple, ensuite la base de données et les paiements.
`
    : `
Continue le projet existant : regarde d'abord le code en place, garde le même style et ne casse rien.
`
}`;
}

const FRONT_RULES = `# Les règles
- Uniquement l'interface pour l'instant : données d'exemple rangées dans un seul fichier, aucune clé, aucun compte à créer.
- Pensé d'abord pour le téléphone (390 px), puis l'ordinateur. Aucun défilement horizontal, boutons d'au moins 44 px.
- Tout en français, phrases courtes, zéro texte de remplissage. N'invente ni avis clients, ni chiffres, ni logos.`;

const END = `# Pour finir
Vérifie que le projet se lance sans erreur et corrige ce qui bloque. Donne-moi le lien pour voir le résultat, puis dis-moi en 3 lignes ce que je dois vérifier. Je débute : explique simplement, et attends mon accord avant de passer à la suite.`;

function backRules(c: GuideChoices, keys: KeyInfo[], links: { label: string; url: string }[], tool: string | null) {
  const where =
    tool === "replit"
      ? "l'onglet Secrets de Replit"
      : tool === "lovable"
        ? "les secrets du projet Lovable"
        : `le fichier .env.local pour mon ordinateur, et ${c.host === "saasfounder" ? `les secrets Supabase pour le site en ligne : ${SUPABASE}/functions/secrets` : c.host === "vercel" ? `Vercel pour le site en ligne : ${VERCEL_ENV}` : "le fichier .env du serveur Hostinger pour le site en ligne"}`;
  return `# Guide-moi avec des liens cliquables
Quand j'ai quelque chose à faire hors du code, donne-moi le lien direct vers la bonne page (jamais « va dans les réglages »), le bouton exact à toucher et ce que je dois voir ensuite. Une seule action à la fois.
${links.length ? `\nLes pages utiles :\n${links.map((l) => `- ${l.label} : ${l.url}`).join("\n")}\n` : ""}${
    keys.length
      ? `
Les variables d'environnement de cette étape :
${keys.map((k) => `- ${k.name} (${k.secret ? "SECRÈTE" : "pas secrète"}) : ${k.what}, ici : ${k.url}`).join("\n")}

Présente-les-moi dans un tableau : nom à copier, lien où trouver la valeur, endroit où la coller.
Je colle les valeurs moi-même dans ${where}
`
      : ""
  }
Ne me demande jamais d'écrire une clé secrète dans cette conversation, ne l'affiche pas et ne la mets jamais dans le code ni dans Git. Mets à jour .env.example avec les noms seulement. Si un lien ne marche plus, dis-moi où cliquer à la place.`;
}

/** The prompt of a step; `feature` picks one of the plan's features. */
export function stepPrompt(id: StepId, ctx: Ctx, feature = 0): string {
  const { plan, c, tool } = ctx;
  const keys = stepKeys(id, c, tool);
  const allInOne = isAllInOne(tool) ? (tool === "lovable" ? "Lovable" : "Replit") : null;
  const back = () => backRules(c, keys, stepLinks(id, c, tool), tool);
  const join = (...parts: string[]) => parts.join("\n\n");
  const questions = plan.questions.slice(0, c.questions);

  switch (id) {
    case "site":
      return join(
        intro(ctx, true).trim(),
        `# À faire : la landing page
Titre : « ${plan.headline} »
Sous-titre : « ${plan.subheadline} »
Bouton principal, le même partout : « ${plan.cta} » (il mène à /connexion)

Les sections, dans cet ordre :
${list(plan.landing_sections)}

En haut, le visiteur comprend en 5 secondes ce que c'est, pour qui et quoi faire. Montre le produit en action avec un vrai aperçu dessiné en code, pas une image vide.`,
        `# Le design
Style : ${STYLE_BRIEF[c.style]}. Couleur d'accent : ${plan.accent_color}, une seule, utilisée avec retenue.
Une police de titre avec du caractère, de très grands titres, des dégradés doux entre les sections et quelques animations au défilement qui aident à comprendre. Rien qui ressemble à un modèle tout fait. Range les couleurs, polices et boutons dans des composants réutilisables : tout le reste du produit les reprendra.`,
        FRONT_RULES,
        END
      );
    case "login":
      return join(
        intro(ctx).trim(),
        `# À faire : la page de connexion
Une page /connexion, avec inscription et connexion au même endroit.
${list([
  c.login === "google" ? "En premier, un grand bouton « Continuer avec Google », puis « ou », puis l'e-mail et le mot de passe" : "E-mail et mot de passe, avec un bouton pour afficher le mot de passe",
  "Un lien « Mot de passe oublié » et sa page",
  "Les messages d'erreur en français clair, sous le bon champ (e-mail déjà utilisé, mot de passe trop court)",
  "L'état de chargement du bouton, impossible à toucher deux fois",
  "Une phrase qui rappelle ce que la personne va obtenir",
  "Les liens vers les conditions et la confidentialité",
])}

Après l'inscription, on arrive sur /bienvenue (l'onboarding). Après une connexion, sur /app. Pour l'instant, simule la connexion dans une seule fonction : on branchera les vrais comptes plus tard, sans toucher à la page.`,
        FRONT_RULES,
        END
      );
    case "onboarding":
      return join(
        intro(ctx).trim(),
        `# À faire : l'onboarding, sur /bienvenue
${questions.length} questions, une seule par écran :

${questions.map((q, i) => `${i + 1}. ${q.question}\n   Réponses : ${q.options.join(" / ")}\n   Sert à : ${q.use}`).join("\n")}

Puis un court écran de préparation, et le résultat : ${plan.onboarding_result}. Ce résultat utilise vraiment les réponses, avec les mots de la personne. Son bouton mène au paywall, sur /offre.`,
        `# Comment ça doit se sentir
${list([
  "Une réponse touchée fait avancer toute seule, avec une transition fluide",
  "Une barre de progression et un bouton retour, sans perdre les réponses",
  "De grandes cartes faciles à toucher au pouce, avec une icône simple",
  "Les réponses restent si la page se recharge",
  "Aucune donnée inutile demandée, aucune promesse de résultat inventée",
])}`,
        FRONT_RULES,
        END
      );
    case "paywall":
      return join(
        intro(ctx).trim(),
        `# À faire : le paywall, sur /offre
${
  c.paywall === "essai"
    ? `Modèle : essai gratuit de ${c.trial} jours avec carte, puis ${euros(c.price)} par mois.
Montre une petite frise : aujourd'hui, l'accès s'ouvre et 0 € est débité ; avant la fin, un e-mail de rappel ; jour ${c.trial}, ${euros(c.price)} sont débités s'il n'a pas annulé.
Bouton : « Commencer mes ${c.trial} jours gratuits »`
    : `Modèle : paiement direct, ${euros(c.price)} par mois, accès immédiat. Pas de version gratuite.
Rappelle juste au-dessus du prix le résultat obtenu à la fin de l'onboarding : c'est ce qu'il débloque.
Bouton : « Débloquer mon accès »`
}

Ce qu'il obtient :
${list(plan.paywall_benefits)}

Sur l'écran : le bénéfice principal en titre, 3 ou 4 avantages concrets, le prix bien visible, un seul bouton, puis 3 questions fréquentes (annuler, sécurité du paiement, ce qui se passe après).`,
        `# Reste honnête
Le prix, la date du premier débit et « annulable à tout moment » sont écrits en clair près du bouton. Pas de faux compte à rebours, pas de faux avis, pas de fausse remise. Pour l'instant, le bouton mène directement à /app : on branchera Stripe plus tard.`,
        FRONT_RULES,
        END
      );
    case "premium":
      return join(
        intro(ctx).trim(),
        `# À faire : l'espace premium, sur /app
Sa première victoire : ${plan.first_win}. Tout l'écran d'accueil mène à elle.

Les écrans :
${list(plan.screens)}

${list([
  "Un accueil qui salue la personne et montre une seule prochaine action, reprise de ses réponses à l'onboarding",
  "Un menu en bas sur téléphone, sur le côté sur ordinateur",
  "Des écrans vides qui disent quoi faire, jamais une page blanche",
  "Une page Compte : son abonnement, un bouton pour le gérer ou l'annuler, la déconnexion",
])}

Ne code pas encore le détail des fonctionnalités : prépare leur place, on les fait une par une juste après.`,
        FRONT_RULES,
        END
      );
    case "features": {
      const f = plan.features[feature] ?? plan.features[0];
      const others = plan.features.filter((x) => x !== f).map((x) => x.name);
      return join(
        intro(ctx).trim(),
        `# À faire : une seule fonctionnalité, « ${f.name} »
${f.what}

Elle est finie quand : ${f.done_when}

${list([
  "Le parcours complet : ouvrir, faire l'action, voir le résultat, le retrouver plus tard",
  "Les 4 états : vide, en cours, réussi, erreur (avec quoi faire)",
  "Le moins de champs possible, avec de bonnes valeurs déjà remplies",
  "Les données passent par un seul fichier de fonctions, pour brancher la vraie base sans refaire l'écran",
])}
${others.length ? `\nNe touche pas aux autres fonctionnalités (${others.join(", ")}) : chacune a sa propre étape.` : ""}`.trim(),
        FRONT_RULES,
        END
      );
    }
    case "auth":
      return join(
        intro(ctx).trim(),
        `# À faire : les vrais comptes et la vraie base de données
${
  allInOne
    ? `Avec la base de données et les comptes intégrés de ${allInOne}, sans me faire créer de compte ailleurs :
${list([
  `Inscription et connexion par e-mail${c.login === "google" ? " et avec Google" : ""}, mot de passe oublié compris`,
  "Un profil créé tout seul à chaque inscription",
  "Chacun ne voit que ses propres données, vérifié par la base elle-même",
  "L'abonnement ne peut être modifié que par le serveur, jamais par l'utilisateur",
])}`
    : c.data === "supabase"
    ? `Avec Supabase :
${list([
  "Guide-moi pour créer le projet (région Europe), puis pour copier les clés",
  `Inscription et connexion par e-mail${c.login === "google" ? " et avec Google (donne-moi l'adresse de redirection exacte à coller chez Google)" : ""}, mot de passe oublié compris`,
  "Une ligne dans la table profiles créée toute seule à chaque inscription",
  "La sécurité par ligne (RLS) activée sur chaque table : chacun ne voit que ses données",
  "L'abonnement (plan, statut, identifiant Stripe) ne peut être modifié que par le serveur, jamais par l'utilisateur",
  "Le SQL rangé dans supabase/migrations, montré et expliqué avant d'être lancé",
])}`
    : `Avec PostgreSQL sur mon serveur :
${list([
  "Un utilisateur et une base réservés à l'application, le port fermé au public",
  "Des comptes gérés par une bibliothèque reconnue, jamais des mots de passe faits maison",
  "Chaque requête vérifie à qui appartiennent les données",
  "Une sauvegarde automatique chaque jour, gardée 7 jours, et un test de restauration",
])}`
}

Les tables :
${list(plan.tables)}

Remplace les données d'exemple par les vraies, enregistre les réponses de l'onboarding, et protège /app : sans compte, retour à /connexion.`,
        back(),
        END
      );
    case "deploy":
      if (allInOne)
        return join(
          intro(ctx).trim(),
          `# À faire : préparer la mise en ligne
${list([
  "Ajoute le titre, la description et l'image de partage de chaque page",
  "Vérifie que l'inscription, la connexion et chaque bouton marchent depuis l'adresse publique du site",
  "Aucune clé secrète dans le code envoyé au navigateur",
  "Corrige ce qui bloque",
])}

Ne me fais créer aucun compte ailleurs : je mets le site en ligne avec le bouton « Publish » de ${allInOne}. À la fin, dis-moi simplement que je peux le toucher.`
        );
      if (c.host === "saasfounder")
        return join(
          intro(ctx).trim(),
          `# À faire : préparer le site pour la mise en ligne\n${EXPORT_PROMPT}\n\nAjoute aussi le titre, la description et l'image de partage de chaque page.`,
          "Ne me demande jamais d'écrire une clé secrète dans cette conversation, et ne la mets jamais dans le code."
        );
      return join(
        intro(ctx).trim(),
        `# À faire : mettre le site en ligne
${
  c.host === "vercel"
    ? list([
        "Vérifie que le build passe, puis pousse le projet sur un dépôt GitHub privé",
        "Guide-moi pour l'importer sur Vercel",
        "Donne-moi la liste de toutes les variables que le code utilise vraiment, avec leur nom exact et où les coller, puis rappelle-moi de redéployer",
      ])
    : list([
        "Vérifie que le build passe, puis pousse le projet sur un dépôt GitHub privé",
        "Donne-moi les commandes une par une pour un VPS Ubuntu : Node.js, le projet, PM2 au démarrage, Nginx et le HTTPS",
        "Donne-moi la liste de toutes les variables que le code utilise vraiment et où les écrire sur le serveur",
      ])
}
${list([
  `Mets la nouvelle adresse du site partout où il le faut${c.data === "supabase" ? ` (dans Supabase : ${SUPABASE}/auth/url-configuration), sinon la connexion renvoie vers mon ordinateur` : ""}`,
  "Explique-moi comment brancher mon nom de domaine quand j'en aurai un",
  "Ajoute le titre, la description et l'image de partage de chaque page, un sitemap.xml et un robots.txt",
  "Si le déploiement échoue, demande-moi le journal d'erreur et corrige la cause",
])}`,
        back(),
        END
      );
    case "payment":
      return join(
        intro(ctx).trim(),
        `# À faire : les paiements avec Stripe, en mode test
Offre : ${euros(c.price)} par mois${c.paywall === "essai" ? `, avec ${c.trial} jours d'essai et carte demandée au départ` : ", payé tout de suite, sans essai"}.

${list([
  "Guide-moi pour créer le produit et son prix, puis pour copier son identifiant",
  "Le bouton du paywall ouvre Stripe Checkout en mode abonnement, relié au compte connecté",
  "Un webhook /api/stripe/webhook vérifie la signature et met à jour l'accès : paiement réussi, abonnement modifié, annulé, paiement échoué. Recevoir deux fois le même événement ne change rien",
  "L'accès s'ouvre grâce au webhook, jamais grâce à la page de retour",
  "Donne-moi l'adresse complète du webhook à coller dans Stripe et les événements exacts à cocher",
  "Le bouton « Gérer mon abonnement » ouvre le portail client Stripe, où l'on peut annuler",
  "Sans abonnement actif, /app renvoie au paywall, vérifié côté serveur",
])}

Fais-moi tester avec la carte 4242 4242 4242 4242, puis une annulation. Le passage en vrai se fera après, avec de nouvelles clés : liste-moi alors ce qui change.`,
        back(),
        END
      );
    case "emails":
      return join(
        intro(ctx).trim(),
        `# À faire : les e-mails avec Resend
${list([
  "Guide-moi pour ajouter mon domaine et copier les enregistrements DNS",
  "Un e-mail de bienvenue avec une seule action à faire",
  c.paywall === "essai" ? "Un rappel avant la fin de l'essai, avec la date, le prix et le lien pour annuler" : "Un e-mail après le paiement, avec le lien vers son espace",
  "Un e-mail quand un paiement échoue, avec le lien pour changer de carte",
  ...(c.data === "supabase" && !allInOne ? [`Les e-mails de connexion envoyés par Resend aussi (réglage SMTP ici : ${SUPABASE}/auth/smtp) : l'envoi intégré de Supabase est très limité`] : []),
  "Un e-mail raté ne bloque jamais l'inscription ni le paiement",
])}

Des e-mails courts, lisibles au téléphone, avec le nom du produit. Les e-mails de publicité ne partent qu'aux personnes qui ont dit oui, avec un lien pour se désinscrire.`,
        back(),
        END
      );
    case "test":
      return join(
        intro(ctx).trim(),
        `# À faire : la vérification complète avant le lancement
Fais le parcours comme un inconnu et corrige ce qui casse :
${list([
  "Landing, inscription, onboarding, paywall, paiement test, espace premium, annulation",
  "Chaque bouton et chaque lien mène quelque part, au téléphone comme à l'ordinateur",
  "Un compte ne peut ni lire ni modifier les données d'un autre, même en changeant l'adresse",
  "Personne n'entre dans /app sans payer",
  "Aucune clé secrète dans le code envoyé au navigateur ni dans l'historique Git",
  "Les appels coûteux (IA, e-mails) sont limités par personne",
])}

Prépare aussi les pages Mentions légales, Conditions de vente, Confidentialité et Remboursement avec des [À COMPLÉTER] là où il manque mes informations. Dis-moi que je dois les faire relire.

Donne-moi d'abord la liste des problèmes, du plus grave au plus léger, puis corrige-les un par un.`,
        END
      );
    case "share":
      return `Salut [prénom] ! Je lance ${plan.name} : ${plan.pitch}

J'aurais besoin de 5 minutes de ton avis. Ouvre ce lien sur ton téléphone et dis-moi :
1. En 10 secondes, tu comprends à quoi ça sert ?
2. À quel moment tu as hésité ?
3. Tu paierais ${euros(c.price)} par mois ? Si non, pourquoi ?

[ton lien]

Sois cash, c'est ce qui m'aide le plus. Merci !`;
  }
}
