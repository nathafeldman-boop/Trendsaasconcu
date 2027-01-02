import { STEPS } from "@/components/onboarding/funnel";
import { CHECKLIST_ITEMS, CODE_TOOLS } from "@/lib/espace/content";

// French, human labels for the admin dashboard: onboarding steps and events.

const STEP_OVERRIDES: Record<string, string> = {
  saas101: "C'est quoi un SaaS ?",
  analysis: "Analyse du profil",
  revenueGoal: "Objectif de revenus",
  domain: "Son univers",
  loading: "Calcul de la projection",
  idea: "Révélation de son idée (ancienne version)",
  cap: "Son cap",
  projection: "Son potentiel (avant le compte)",
  barrier: "Écran « barrière »",
  account: "Création du compte",
  todayGoal: "Priorité du moment",
  objective: "Son objectif",
  journey: "Le parcours proposé",
  method: "La méthode",
  commitment: "Engagement",
  value: "Tout ce qu'il reçoit",
  commit: "Empreinte d'engagement",
  build: "Génération de son business",
  payments: "Moyen de paiement",
  deadline: "Date de sa première vente",
  autoClients: "Business qui tourne seul",
  price: "Prix facturé à ses clients",
  doneForYou: "Business créé à sa place",
  potential: "Analyse de son potentiel",
  phone: "L'iPhone",
  guarantee: "Promesse de remboursement",
  plans: "Choix de la formule",
  proof: "Écran « Tu n'es pas seul »",
  almost: "« On y est presque »",
  ideaIntro: "Présentation : l'idée",
  diagnosis: "Ce qui le bloque",
  // Steps of earlier versions of the questionnaire, so older visits read well.
  age: "Son âge",
  currentIncome: "Ses revenus actuels",
  platforms: "Ses plateformes",
  site: "A-t-il déjà un SaaS ?",
  siteUrl: "Adresse de son site",
  frustrations: "Ses frustrations",
  blocker: "Ce qui l'a arrêté",
  refusals: "Ce qu'il refuse de faire",
  lifeGoal: "Ce qu'il cherche au fond",
  phrase: "Sa phrase dans un an",
  market: "À qui il veut vendre",
};

export function stepLabel(id: string) {
  if (STEP_OVERRIDES[id]) return STEP_OVERRIDES[id];
  const step = STEPS.find((s) => s.id === id);
  if (step && "kicker" in step && step.kicker) return step.kicker;
  return id;
}

/** The order steps appear in the questionnaire, for the drop-off chart. */
/** In today's questionnaire, and shown to everyone (not only after some answers). */
export function isCurrentStep(id: string) {
  return STEPS.some((s) => s.id === id);
}
export function isConditionalStep(id: string) {
  return Boolean(STEPS.find((s) => s.id === id)?.condition);
}

export function stepOrder(id: string) {
  const index = STEPS.findIndex((s) => s.id === id);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

const TIER_LABELS: Record<string, string> = {
  launch: "prix de bienvenue",
  standard: "prix standard",
  exit: "offre avant de partir",
  weekly: "offre 1 semaine",
};

const PLAN_LABELS: Record<string, string> = {
  monthly: "1 mois",
  quarterly: "3 mois",
  lifetime: "à vie",
  weekly: "1 semaine",
  annual: "annuelle",
};

type Props = Record<string, unknown> | null | undefined;

function text(value: unknown) {
  return value == null ? "" : String(value);
}

export function eventLabel(name: string, props: Props, path?: string | null) {
  const p = props ?? {};
  switch (name) {
    case "page_view":
      return `Visite ${path ?? "une page"}`;
    case "hero_submitted":
      return p.has_idea ? "Écrit son idée sur la page d'accueil" : `Clique sur « Lancer mon business » (accueil${p.from ? `, ${text(p.from)}` : ""})`;
    case "onboarding_step":
      return `Questionnaire : ${stepLabel(text(p.step))}`;
    case "idea_found":
      return "Son idée est trouvée (elle l'attend dans son espace)";
    case "idea_revealed":
      return `${p.regenerate ? "Voit une 2e idée" : "Voit son idée"} dans le questionnaire${p.source === "library" ? " (bibliothèque)" : ""}`;
    case "idea_kept":
      return `Garde l'idée « ${text(p.title)} » à ${text(p.price)} €/mois`;
    case "signup_completed":
      return `Crée son compte${p.method === "google" ? " avec Google" : ""}`;
    case "login":
      return `Se connecte${p.method === "google" ? " avec Google" : ""}`;
    case "google_clicked":
      return "Clique sur « Continuer avec Google »";
    case "pricing_viewed":
      return "Voit les prix";
    case "checkout_clicked":
      return `Choisit la formule ${PLAN_LABELS[text(p.plan)] ?? text(p.plan)}${TIER_LABELS[text(p.tier)] ? ` (${TIER_LABELS[text(p.tier)]})` : ""}`;
    case "plan_selected":
      return `Sélectionne la formule ${PLAN_LABELS[text(p.plan)] ?? text(p.plan)}`;
    case "last_step_pay":
      return `Ouvre le paiement de la formule ${PLAN_LABELS[text(p.plan)] ?? text(p.plan)}`;
    case "terms_missing":
      return "Clique sans cocher la case des CGV";
    case "terms_accepted":
      return `Accepte les CGV pour la formule ${PLAN_LABELS[text(p.plan)] ?? text(p.plan)}`;
    case "exit_offer_shown":
      return "Voit l'offre « à vie à 100 € » en voulant partir";
    case "exit_offer_chosen":
      return "Choisit l'offre « à vie à 100 € »";
    case "weekly_offer_shown":
      return "Revient d'un paiement pas terminé : voit l'offre 1 semaine";
    case "weekly_offer_chosen":
      return "Choisit l'offre 1 semaine à 10 €";
    case "abandon_reasons_shown":
      return "Revient d'un paiement pas terminé : on lui demande ce qui l'a bloqué";
    case "checkout_abandon_reason":
      return `Dit ce qui l'a bloqué : ${ABANDON_LABELS[text(p.reason)] ?? text(p.reason)}`;
    case "checkout_reminder_sent":
      return "Reçoit l'email de rappel (paiement pas terminé)";
    case "double_payment_blocked":
      return "Déjà membre : le site a empêché un deuxième paiement";
    case "offer_started":
      return "Voit les prix : le chrono du prix de bienvenue démarre";
    case "offer_expired":
      return "Laisse expirer son prix de bienvenue";
    case "payment_completed": {
      const amount = Number(p.amount);
      const shown = Number.isFinite(amount) ? amount.toLocaleString("fr-FR", { minimumFractionDigits: 2 }) : text(p.amount);
      return `Paie ${shown} € (formule ${PLAN_LABELS[text(p.plan)] ?? text(p.plan)})${p.recovered ? " via l'email de rappel" : ""}`;
    }
    case "subscription_canceled":
      return "Résilie son abonnement";
    case "in_app_hint_shown":
      return `Voit le message « ouvre dans Safari » (${text(p.app)})`;
    case "open_in_safari_clicked":
      return "Clique sur « Ouvrir dans Safari »";
    case "in_app_link_copied":
      return "Copie le lien pour Safari";
    case "access_code_redeemed":
      return "Utilise un code d'accès";
    case "idea_saved":
      return p.source === "ai" ? "Choisit une idée proposée par l'IA" : "Enregistre sa propre idée";
    case "ideas_generated":
      return p.regenerate ? "Redemande 3 idées à l'IA" : "Demande 3 idées à l'IA";
    case "library_opened":
      return `Regarde ${text(p.saas)} dans la bibliothèque`;
    case "library_idea_used":
      return `Prend une piste de la bibliothèque (${text(p.saas)})`;
    case "competitors_searched":
      return p.ok ? "Analyse ses concurrents" : "Cherche ses concurrents, sans résultat";
    case "tool_chosen":
      return `Choisit ${CODE_TOOLS.find((t) => t.id === p.tool)?.name ?? text(p.tool)} pour coder`;
    case "build_prompt_generated":
      return p.regenerate ? "Refait son plan de création" : "Génère son plan de création";
    case "guide_choice":
      return `Choix dans le guide : ${Object.entries(p).map(([k, v]) => `${k} = ${text(v)}`).join(", ")}`;
    case "prompt_copied":
      return `Copie un prompt (${text(p.label)})`;
    case "checklist_toggled": {
      const item = CHECKLIST_ITEMS.find((i) => i.id === p.item)?.label ?? text(p.item);
      return `${p.done ? "Coche" : "Décoche"} « ${item} »`;
    }
    case "mvp_launched":
      return "Déclare son MVP lancé";
    case "coach_message":
      return p.has_image ? "Envoie une capture au coach IA" : "Écrit au coach IA";
    case "stripe_connected":
      return "Connecte son Stripe";
    case "member_site_saved":
      return `Met le lien de son site (${text(p.host)})${p.reachable === false ? ", qui ne répond pas" : ""}`;
    case "site_published":
      return `${p.first ? "Met son site en ligne chez nous" : "Met à jour son site hébergé"} (${text(p.host)})`;
    case "day_goal_set":
      return `Se fixe un objectif du jour : ${text(p.goal)} €`;
    case "day_logged":
      return `Note sa journée : ${text(p.revenue)} €${p.views != null ? `, ${text(p.views)} vues` : ""}`;
    case "mcp_tool_used":
      return `Son IA utilise SaaSFounder (${text(p.tool)})`;
    case "project_switched":
      return `Ouvre son projet ${text(p.to)}`;
    case "second_project_checkout":
      return `Ouvre le paiement du 2e projet (${text(p.offer)})`;
    case "second_project_paid":
      return `Paie son 2e projet : ${text(p.amount)} €`;
    case "stats_site_added":
      return "Ajoute son site dans Visiteurs";
    case "stats_connected":
      return "Son site est branché aux statistiques";
    case "stats_funnel_saved":
      return "Enregistre son funnel";
    case "stats_advice":
      return "Demande à l'IA quoi corriger sur son site";
    case "stripe_disconnected":
      return "Déconnecte son Stripe";
    case "channel_chosen":
      return `Choisit le canal ${text(p.channel)}`;
    case "video_ideas_generated":
      return "Génère des idées de vidéos";
    case "video_saved":
      return "Enregistre le lien de sa vidéo";
    case "views_logged":
      return `Note ${text(p.views)} vues sur sa vidéo`;
    case "recommendation_opened":
      return `Ouvre une recommandation (${text(p.id)})`;
    case "billing_portal_opened":
      return "Ouvre la gestion de son abonnement";
    case "vsl_played":
      return `Lance la vidéo de démo (${text(p.film)})`;
    case "vsl_completed":
      return `Regarde la vidéo de démo jusqu'au bout (${text(p.film)})`;
    case "vsl_cta_clicked":
      return `Clique sur « ${text(p.label)} » à la fin de la vidéo`;
    case "welcome_tour_opened":
      return p.auto ? "Voit la visite guidée après son paiement" : "Ouvre la visite guidée";
    case "connect_clicked":
      return `Clique sur « Se connecter avec ${text(p.provider)} »`;
    case "account_connected":
      return `Connecte son compte ${text(p.provider)}`;
    case "account_disconnected":
      return `Déconnecte son compte ${text(p.provider)}`;
    case "repo_created":
      return p.repo ? `Pilote auto : dépôt GitHub créé (${text(p.repo)})` : "Pilote auto : crée son dépôt GitHub";
    case "database_created":
      return "Pilote auto : lance la création de sa base Supabase";
    case "database_ready":
      return "Pilote auto : sa base Supabase est prête";
    case "build_tool_opened":
      return `Pilote auto : ouvre ${text(p.tool)} pour construire`;
    case "netlify_opened":
      return "Pilote auto : ouvre Netlify";
    case "site_saved":
      return `Pilote auto : site en ligne (${text(p.host)})`;
    case "domain_connected":
      return `Pilote auto : branche son domaine ${text(p.domain)}`;
    case "payment_failed": {
      const reason = PAYMENT_FAILURES[text(p.reason)] ?? "la banque a refusé";
      return `Paiement de ${text(p.amount)} € pas passé : ${reason}`;
    }
    default:
      return ACTION_NAMES[name] ?? name;
  }
}

/** Short names for the "actions" table (one row per event name). */
export const ACTION_NAMES: Record<string, string> = {
  hero_submitted: "Commence depuis l'accueil",
  idea_revealed: "Voit son idée (questionnaire)",
  idea_kept: "Garde son idée (questionnaire)",
  signup_completed: "Crée son compte",
  login: "Se connecte",
  google_clicked: "Clique sur Google",
  pricing_viewed: "Voit les prix",
  checkout_clicked: "Clique sur une formule",
  offer_started: "Démarre le chrono de l'offre",
  offer_expired: "Laisse expirer l'offre",
  plan_selected: "Sélectionne une formule",
  last_step_pay: "Ouvre le paiement",
  terms_missing: "Oublie la case des CGV",
  terms_accepted: "Accepte les CGV",
  exit_offer_shown: "Voit l'offre de sortie",
  exit_offer_chosen: "Prend l'offre de sortie",
  weekly_offer_shown: "Voit l'offre 1 semaine",
  weekly_offer_chosen: "Prend l'offre 1 semaine",
  abandon_reasons_shown: "Revient sans avoir payé",
  checkout_abandon_reason: "Dit ce qui l'a bloqué",
  checkout_reminder_sent: "Reçoit le rappel de paiement",
  renewal_reminder_sent: "Reçoit la relance de renouvellement",
  renewal_reminder_click: "Clique sur la relance de renouvellement",
  payment_completed: "Paie",
  payment_failed: "Paiement pas passé",
  email_offer_click: "Clique sur la réduction reçue par email",
  double_payment_blocked: "Deuxième paiement empêché",
  refund_requested: "Demande un remboursement",
  in_app_checkout_closed: "Ferme la page de paiement",
  last_step_shown: "Voit la dernière étape avant de payer",
  last_step_closed: "Ferme la dernière étape avant de payer",
  contract_shown: "Voit le contrat d'engagement",
  contract_signed: "Signe le contrat d'engagement",
  contact_opened: "Ouvre la bulle de contact",
  contact_answered: "L'assistant répond à un message",
  contact_to_team: "Demande à montrer son message à l'équipe",
  contact_sent: "Envoie un message depuis la bulle de contact",
  team_message_closed: "Ferme le message de l'équipe",
  contact_hidden: "Ferme la bulle de contact",
  ab_exposure: "Participe à un test A/B",
  guide_choice: "Fait un choix dans le guide",
  idea_found: "Son idée est trouvée",
  format_compare_opened: "Ouvre le comparateur de vidéos",
  format_compare_started: "Lance une comparaison de vidéo",
  format_compare_done: "Reçoit l'analyse de sa vidéo",
  tour_started: "Commence la visite guidée",
  tour_step: "Avance dans la visite guidée",
  tour_tool_chosen: "Choisit son outil dans la visite guidée",
  tour_finished: "Finit la visite guidée",
  tour_skipped: "Passe la visite guidée",
  tour_checklist_reset: "Remet la visite guidée à zéro",
  welcome_tour_opened: "Ouvre la visite guidée",
  netlify_opened: "Ouvre Netlify",
  subscription_canceled: "Résilie",
  in_app_hint_shown: "Voit le message Safari",
  open_in_safari_clicked: "Ouvre dans Safari",
  in_app_link_copied: "Copie le lien Safari",
  access_code_redeemed: "Utilise un code d'accès",
  idea_saved: "Choisit son idée",
  ideas_generated: "Demande 3 idées IA",
  library_opened: "Regarde un SaaS de la bibliothèque",
  library_idea_used: "Prend une piste de la bibliothèque",
  shortcut_clicked: "Suit un raccourci vers une autre page",
  library_video_opened: "Regarde un format vidéo de la bibliothèque",
  competitors_searched: "Cherche ses concurrents",
  tool_chosen: "Choisit son outil",
  build_prompt_generated: "Génère son plan",
  first_site_online: "Met son premier site en ligne",
  prompt_copied: "Copie un prompt",
  checklist_toggled: "Coche la checklist",
  mvp_launched: "Lance son MVP",
  member_site_saved: "Met le lien de son site",
  site_published: "Met son site en ligne chez nous",
  site_advice: "Demande l'avis de l'IA sur son site",
  site_preview_size: "Change la taille de l'aperçu de son site",
  domain_guide_opened: "Ouvre le guide du nom de domaine",
  domain_checked: "Vérifie son nom de domaine",
  day_goal_opened: "Voit « combien pour ton premier jour ? »",
  day_goal_set: "Se fixe un objectif du jour",
  day_check_opened: "Voit « combien tu as fait ? »",
  day_logged: "Note sa journée",
  mcp_key_created: "Crée son lien pour relier son IA",
  mcp_app_picked: "Choisit l'IA à relier",
  mcp_tool_used: "Son IA utilise SaaSFounder",
  project_switched: "Change de projet",
  coach_pack_checkout: "Ouvre le paiement d'un pack de questions",
  coach_pack_paid: "Achète un pack de questions au coach",
  second_project_checkout: "Ouvre le paiement du 2e projet",
  second_project_paid: "Paie son 2e projet",
  second_project_ended: "Son 2e projet est en pause",
  coach_message: "Écrit au coach IA",
  stripe_connected: "Connecte Stripe",
  stripe_disconnected: "Déconnecte Stripe",
  channel_chosen: "Choisit un canal",
  video_ideas_generated: "Idées de vidéos",
  video_saved: "Enregistre sa vidéo",
  views_logged: "Note ses vues",
  recommendation_opened: "Ouvre une recommandation",
  billing_portal_opened: "Gère son abonnement",
  vsl_played: "Lance la vidéo de démo",
  vsl_completed: "Finit la vidéo de démo",
  vsl_cta_clicked: "Clique à la fin de la vidéo",
  account_connected: "Connecte un compte (pilote auto)",
  repo_created: "Dépôt GitHub créé",
  database_ready: "Base Supabase prête",
  build_tool_opened: "Ouvre son outil de code",
  site_saved: "Site en ligne (Netlify)",
  domain_connected: "Domaine branché",
};

export const SOURCE_LABELS: Record<string, string> = {
  direct: "Direct / inconnu",
  tiktok: "TikTok",
  instagram: "Instagram",
  facebook: "Facebook",
  x: "X (Twitter)",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  snapchat: "Snapchat",
  google: "Google",
  bing: "Bing",
};

export const DEVICE_LABELS: Record<string, string> = {
  mobile: "Mobile",
  tablet: "Tablette",
  desktop: "Ordinateur",
  inconnu: "Inconnu",
};

const ABANDON_LABELS: Record<string, string> = {
  "no-card": "pas de carte bancaire",
  bank: "sa banque a bloqué ou demandé de valider",
  price: "trop cher",
  trust: "pas sûr que ça marche",
  looking: "voulait juste voir le prix",
};

/** Why a payment didn't go through (Stripe decline codes). */
const PAYMENT_FAILURES: Record<string, string> = {
  klarna_payment_declined: "annulé ou refusé chez Klarna",
  transaction_not_allowed: "sa carte n'autorise pas ce paiement",
  insufficient_funds: "pas assez d'argent sur la carte",
  card_velocity_exceeded: "plafond de la carte dépassé",
  withdrawal_count_limit_exceeded: "plafond de la carte dépassé",
  expired_card: "carte expirée",
  incorrect_cvc: "code de sécurité faux",
  incorrect_number: "numéro de carte faux",
  authentication_required: "pas validé dans l'appli de la banque",
  payment_intent_authentication_failure: "pas validé dans l'appli de la banque",
  lost_card: "carte déclarée perdue",
  stolen_card: "carte déclarée volée",
};
