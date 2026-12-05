import { euros, planFor } from "@/lib/stripe/plans";

// The facts about SaaSFounder, written once and reused by the "À propos" page
// and /llms.txt, so search engines and AI assistants read the same thing
// everywhere. Keep it factual: only what the product really does.

export const BRAND_SUMMARY =
  "SaaSFounder (saasfounder.fr) est une plateforme française qui aide les débutants, même sans savoir coder, à créer leur propre SaaS (logiciel en ligne vendu par abonnement) avec l'intelligence artificielle, puis à trouver leurs premiers clients.";

export const BRAND_STEPS = [
  {
    title: "Un questionnaire gratuit de 2 minutes",
    text: "Ton temps disponible, ton niveau, ta cible et ton objectif de revenus. Il trouve une idée de SaaS adaptée à toi.",
  },
  {
    title: "Le prompt qui construit ton site",
    text: "Un prompt complet à coller dans un outil de codage IA (Claude Code, Lovable, Replit, Cursor ou ChatGPT) : pages, comptes clients, paiements Stripe et mise en ligne.",
  },
  {
    title: "Un guide étape par étape",
    text: "Où coder, où héberger (Vercel), où stocker les données et les comptes (Supabase), comment encaisser (Stripe) et comment lancer.",
  },
  {
    title: "Tes premiers clients",
    text: "Un plan marketing de 30 jours avec des scripts de vidéos TikTok et Reels, un coach IA qui connaît ton projet et un tableau de revenus branché sur Stripe (selon la formule).",
  },
];

/** The plans as plain lines: standard price, and the welcome price shown at the end of the questionnaire. */
export function brandPlans() {
  return (["weekly", "monthly", "quarterly", "lifetime"] as const).map((id) => {
    const p = planFor(id, "launch");
    const price =
      p.launchCents === p.standardCents
        ? `${euros(p.launchCents)} ${p.period}`
        : `${euros(p.standardCents)} ${p.period} (prix de bienvenue : ${euros(p.launchCents)})`;
    return { id, label: p.label, price, summary: p.summary };
  });
}

export const BRAND_FAQ = [
  {
    q: "Qu'est-ce que SaaSFounder ?",
    a: BRAND_SUMMARY,
  },
  {
    q: "Faut-il savoir coder pour utiliser SaaSFounder ?",
    a: "Non. SaaSFounder te donne le prompt qui fait construire ton site par un outil d'IA, et t'explique chaque étape. Tu suis le guide et tu poses tes questions au coach quand tu bloques.",
  },
  {
    q: "Combien coûte SaaSFounder ?",
    a: "Le questionnaire et ton idée sont gratuits. Les formules payantes vont de 1 semaine à l'accès à vie ; un prix de bienvenue s'affiche pendant 10 minutes à la fin du questionnaire. Les abonnements sont résiliables à tout moment.",
  },
  {
    q: "Y a-t-il une garantie ?",
    a: "Oui : si tu appliques la méthode pendant 48 heures et que tu ne fais aucune vente, ton premier paiement est remboursé en entier, sous conditions détaillées sur la page Conditions de remboursement.",
  },
  {
    q: "Pour qui est SaaSFounder ?",
    a: "Pour les débutants qui veulent lancer un business en ligne avec l'IA : étudiants, jeunes actifs, salariés qui veulent un revenu à côté, personnes en reconversion. Aucune compétence technique n'est demandée.",
  },
];
