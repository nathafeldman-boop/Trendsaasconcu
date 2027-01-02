import type { Brand } from "@/components/ui/brand-logo";
import { GUIDE_STEPS } from "@/lib/espace/guide";

// The member area's static guidance, shared by the tabs (client) and the
// coach's project context (server). Prices and free tiers of third-party
// tools change often, so the copy points people to check the tool's own
// page instead of quoting numbers.

export type ToolOption = {
  id: string;
  name: string;
  desc: string;
  /** Simple Icons logo; tools it doesn't carry show their initial. */
  brand?: Brand;
  recommended?: boolean;
  /** The easiest for someone who never built anything. */
  easy?: boolean;
  url: string;
  /** The cheapest way in, shown as a badge (offers change: checked against the tool's site). */
  minPlan?: string;
};

/** Étape « Où coder » : the AI coding tool the build prompt is written for. */
export const CODE_TOOLS: ToolOption[] = [
  {
    id: "lovable",
    name: "Lovable",
    recommended: true,
    desc: "Tu décris, il crée le site sous tes yeux. Rien à installer, et un bouton pour le mettre en ligne. Quelques créations gratuites par jour, puis un abonnement si tu veux aller plus vite.",
    easy: true,
    url: "https://lovable.dev",
    minPlan: "0 $ pour commencer",
  },
  {
    id: "claude",
    brand: "claude",
    name: "Claude Code",
    desc: "Très solide, mais payant et plus technique. Pour ceux qui ont déjà un abonnement Claude.",
    url: "https://claude.com/claude-code",
    minPlan: "Dès 20 $/mois",
  },
  {
    id: "replit",
    brand: "replit",
    name: "Replit",
    desc: "Éditeur en ligne avec IA intégrée (Replit Agent). Rien à installer, code et hébergement au même endroit.",
    url: "https://replit.com",
    minPlan: "3 jours d'essai, puis payant",
  },
  {
    id: "cursor",
    brand: "cursor",
    name: "Cursor",
    desc: "Un éditeur de code avec IA intégrée, pour ceux qui veulent voir et modifier les fichiers eux-mêmes.",
    url: "https://cursor.com",
    minPlan: "0 $ · Pro 20 $/mois",
  },
  {
    id: "chatgpt",
    name: "ChatGPT / Codex",
    desc: "Il écrit le code, mais ne met pas ton site en ligne tout seul. Pour ceux qui savent déjà quoi faire du code.",
    url: "https://chatgpt.com",
    minPlan: "0 $ · Codex dès 20 $",
  },
];

/** Étape « Où héberger ». */
export const HOSTS: (ToolOption & { steps: string[]; prompt: string })[] = [
  {
    id: "vercel",
    brand: "vercel",
    name: "Vercel",
    desc: "Le plus simple pour un SaaS moderne : tu relies ton dépôt GitHub, chaque modification est mise en ligne automatiquement.",
    recommended: true,
    url: "https://vercel.com/new",
    steps: [
      "Crée un compte Vercel avec ton compte GitHub (l'offre gratuite suffit pour démarrer).",
      "Demande à ton outil de code de pousser le projet sur un dépôt GitHub (le prompt ci-dessous le fait).",
      "Sur Vercel : Add New → Project → choisis le dépôt → Deploy.",
      "Dans Settings → Environment Variables, ajoute les mêmes clés qu'en local (Supabase, Stripe...), puis Redeploy.",
      "Branche ton nom de domaine dans Settings → Domains quand tu en as un.",
    ],
    prompt:
      "Prépare mon projet pour un déploiement sur Vercel : vérifie que `npm run build` passe sans erreur, liste toutes les variables d'environnement nécessaires dans un fichier .env.example (sans les valeurs), puis pousse le code sur un nouveau dépôt GitHub privé et donne-moi le lien. Explique chaque étape simplement.",
  },
  {
    id: "hostinger",
    brand: "hostinger",
    name: "Hostinger",
    desc: "Bon choix si tu veux un nom de domaine et un hébergement au même endroit, ou un VPS pour tout héberger toi-même.",
    url: "https://www.hostinger.com",
    steps: [
      "Pour un site Node/Next.js, prends un plan qui supporte Node.js ou un VPS (l'hébergement « web » classique ne suffit pas).",
      "Sur un VPS : choisis l'image Ubuntu, connecte-toi en SSH, installe Node.js, puis clone ton dépôt GitHub.",
      "Lance l'app avec un gestionnaire de processus (PM2) et place Nginx devant pour le HTTPS.",
      "Pointe ton domaine vers l'adresse IP du VPS dans la zone DNS de Hostinger.",
    ],
    prompt:
      "Je veux héberger mon SaaS sur un VPS Hostinger (Ubuntu). Écris-moi pas à pas les commandes pour : installer Node.js LTS, cloner mon dépôt GitHub, installer les dépendances, builder, lancer l'app avec PM2 au démarrage, et configurer Nginx + HTTPS (Let's Encrypt) pour mon domaine. Explique chaque commande comme à un débutant.",
  },
];

/** Étape « Données et comptes ». */
export const DATA_OPTIONS: (ToolOption & { steps: string[]; prompt: string })[] = [
  {
    id: "supabase",
    brand: "supabase",
    name: "Supabase",
    desc: "Base de données, comptes utilisateurs (email, Google) et stockage de fichiers, prêts en quelques minutes. Gratuit pour démarrer.",
    recommended: true,
    url: "https://supabase.com/dashboard",
    steps: [
      "Crée un projet sur supabase.com (région Europe, garde bien le mot de passe de la base).",
      "Dans Project Settings → API keys, copie l'URL du projet et la clé « publishable ».",
      "Colle le prompt ci-dessous dans ton outil de code : il crée les tables et branche l'inscription.",
      "Dans Authentication → URL Configuration, mets l'adresse de ton site en Site URL.",
      "Attention : un projet gratuit se met en pause après une période sans activité. Passe en Pro quand tu as des clients.",
    ],
    prompt:
      "Branche Supabase à mon projet : installe le client officiel, crée les tables nécessaires à mon SaaS avec la sécurité au niveau des lignes (RLS) activée sur chacune, ajoute l'inscription et la connexion par email, et protège les pages réservées aux utilisateurs connectés. Lis l'URL et la clé depuis les variables d'environnement. Montre-moi le schéma des tables avant de les créer.",
  },
  {
    id: "vps",
    brand: "hostinger",
    name: "VPS (Hostinger)",
    desc: "Tu héberges toi-même ta base (PostgreSQL ou Supabase auto-hébergé). Pas de pause, mais tu gères sauvegardes et mises à jour.",
    url: "https://www.hostinger.com/vps",
    steps: [
      "Prends un VPS d'au moins 4 Go de RAM si tu veux y installer Supabase (8 Go plus confortable).",
      "Choisis le modèle « Ubuntu + Supabase » à la création du VPS, ou installe PostgreSQL seul.",
      "Configure un service d'envoi d'emails (Brevo, Resend…) pour les emails de confirmation.",
      "Programme une sauvegarde automatique de la base, chaque jour.",
    ],
    prompt:
      "J'héberge ma base PostgreSQL sur un VPS. Aide-moi à : créer un utilisateur et une base dédiés à mon app, n'ouvrir le port qu'à mon serveur d'application, programmer une sauvegarde quotidienne avec rotation sur 7 jours, et brancher mon projet dessus via une variable d'environnement DATABASE_URL. Explique chaque étape simplement.",
  },
];

export const PAYMENT_GUIDE = {
  steps: [
    "Crée un compte sur stripe.com et reste en mode test au début : aucune vraie carte n'est débitée.",
    "Crée ton produit et son prix (Catalogue de produits → Ajouter un produit → prix récurrent mensuel).",
    "Colle le prompt ci-dessous dans ton outil de code pour brancher Stripe Checkout et le webhook.",
    "Teste un paiement avec la carte 4242 4242 4242 4242 (date future, CVC au hasard).",
    "Passe en mode live seulement quand tout marche, avec tes clés live dans les variables d'environnement.",
  ],
  prompt:
    "Ajoute les paiements Stripe à mon SaaS : un bouton « S'abonner » qui ouvre Stripe Checkout en mode abonnement avec mon prix (identifiant lu depuis STRIPE_PRICE_ID), un webhook /api/stripe/webhook qui vérifie la signature et active l'accès de l'utilisateur sur checkout.session.completed, le désactive sur customer.subscription.deleted, et un lien « Gérer mon abonnement » vers le portail client Stripe. Clés lues depuis les variables d'environnement, jamais dans le code.",
};

/** The launch checklist is the guide's steps, so progress has one source. */
export const CHECKLIST_ITEMS: { id: string; label: string }[] = GUIDE_STEPS.map((s) => ({ id: s.id, label: s.check }));

export const CHECKLIST_HELP: Record<string, string[]> = {
  site: [
    "Colle le prompt en entier, sans le modifier la première fois, et laisse l'outil finir avant de juger.",
    "Ouvre la page sur ton téléphone : en 5 secondes, on comprend à quoi ça sert ?",
    "Un détail ne va pas ? Dis-le en une phrase (« le titre est trop petit »), plutôt que de tout redemander.",
  ],
  login: [
    "Essaie un e-mail mal écrit et un mot de passe trop court : le message doit être clair.",
    "Vérifie que le bouton t'emmène bien à l'onboarding.",
  ],
  onboarding: [
    "Réponds à toutes les questions sur ton téléphone, d'une seule main.",
    "Reviens en arrière : tes réponses doivent être encore là.",
    "Change une réponse : le résultat final doit changer aussi.",
  ],
  paywall: [
    "Le prix, la date du premier paiement et la façon d'annuler se lisent sans chercher.",
    "Montre l'écran à quelqu'un : il doit pouvoir dire ce qu'il obtient en payant.",
  ],
  premium: [
    "En arrivant, tu sais quoi faire en premier sans réfléchir.",
    "Chaque écran vide explique comment le remplir.",
  ],
  features: [
    "Va au bout de l'action principale avec chaque fonctionnalité, une par une.",
    "Colle le prompt suivant seulement quand la fonctionnalité en cours marche.",
  ],
  auth: [
    "Crée un compte test avec un email que tu contrôles, déconnecte-toi, puis reconnecte-toi.",
    "Essaie volontairement un mauvais mot de passe : tu dois voir un message d'erreur clair, pas une page blanche.",
    "Teste aussi le « mot de passe oublié » s'il existe : c'est souvent oublié et ça bloque de vrais utilisateurs.",
  ],
  payment: [
    "Reste en mode test : aucune vraie carte n'est débitée.",
    "Paie avec la carte 4242 4242 4242 4242 (date future, code au hasard) et vérifie que l'accès s'ouvre.",
    "Annule l'abonnement : l'accès doit se fermer au bon moment.",
    "Ne partage jamais tes clés Stripe dans un message ou un dépôt public.",
  ],
  emails: [
    "Crée un compte avec une autre adresse : l'e-mail de bienvenue arrive, et pas dans les spams.",
    "Teste le mot de passe oublié jusqu'au bout.",
  ],
  deploy: [
    "Ajoute dans l'hébergeur les mêmes variables d'environnement qu'en local, sinon le site en ligne ne se connecte à rien.",
    "Ouvre le lien sur ton téléphone en plus de l'ordinateur pour vérifier l'affichage.",
  ],
  test: [
    "Fais tout le parcours comme un inconnu : inscription, paiement en mode test, fonctionnalité principale.",
    "Note chaque endroit où tu hésites, même un détail : c'est là que bloquera un vrai visiteur.",
    "Fais tester quelqu'un de ton entourage sans rien lui expliquer, et regarde où il bute.",
  ],
  share: [
    "Choisis 5 personnes qui ressemblent à tes futurs clients, pas juste ta famille par politesse.",
    "Envoie le lien avec une question précise : « est-ce que tu comprends en 10 secondes à quoi ça sert ? ».",
    "Note tout ce qu'ils disent : ça sert à repérer les frictions, pas à valider que tout est parfait.",
  ],
};

/** Shown when the AI isn't available for the "trouve-moi une idée" step. */
export const IDEA_SUGGESTIONS = [
  "Les artisans dictent ce qu'ils ont fait sur le chantier et prennent trois photos : leur client reçoit un compte rendu propre, et tout l'historique du chantier reste au même endroit.",
  "Les restaurants changent un plat : leur carte en ligne, le QR code des tables et la liste des allergènes se mettent à jour tout seuls.",
  "Les éducateurs canins donnent leurs exercices de la semaine, le maître envoie sa vidéo depuis son téléphone, et l'éducateur suit les progrès de chaque chien entre deux séances.",
];
