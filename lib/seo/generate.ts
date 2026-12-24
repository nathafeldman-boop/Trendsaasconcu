import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { generateParsed } from "@/lib/claude/generate";
import { FAMILIES, type SeoFamily } from "@/lib/seo/topics";

// Writes one SEO page with Claude. The page must be useful on its own:
// specific to its subject, concrete, honest (no invented figures), and
// pointing to the next step with SaaSFounder only at the end.

// Plain shape for structured output (no length constraints, which the
// output format does not enforce); quality is checked after generation.
export const SeoContentSchema = z.object({
  title: z.string(),
  description: z.string(),
  intro: z.string(),
  sections: z.array(z.object({ heading: z.string(), body: z.string() })),
  faq: z.array(z.object({ q: z.string(), a: z.string() })),
});

const STOP = new Set(["comment", "pour", "avec", "sans", "dans", "quand", "quel", "quelle", "quels", "quelles", "faire", "etre", "avoir", "plus", "son", "sa", "ses", "une", "des", "les", "est", "que", "qui", "ans", "2026", "2027", "meilleur", "meilleurs", "meilleures", "idee", "idees", "gagner", "argent", "ligne", "jeune", "jeunes"]);

function norm(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ");
}

/** The words of a subject that a page about it should repeat in its title. */
export function topicKeywords(topic: string) {
  return norm(topic).split(/\s+/).filter((w) => w.length >= 4 && !STOP.has(w));
}

/** True when the title misses more than half of the subject's main words, or its age: the page drifted off topic. */
export function offTopic(topic: string, title: string) {
  const t = norm(title);
  const age = norm(topic).match(/\b(\d+) ans\b/)?.[1];
  if (age && !t.includes(age)) return true;
  const keys = topicKeywords(topic);
  const kept = keys.filter((k) => t.includes(k.slice(0, Math.max(4, k.length - 2))));
  return kept.length < keys.length / 2;
}

/** Why a page is not good enough to publish, or null when it is. */
export function qualityProblem(c: SeoContent, topic?: string) {
  if (topic && offTopic(topic, c.title)) return "title off topic";
  const words = [c.intro, ...c.sections.map((s) => s.body), ...c.faq.map((f) => f.a)].join(" ").split(/\s+/).length;
  if (c.title.length < 15 || c.title.length > 90) return "title length";
  if (c.description.length < 80) return "description too short";
  if (c.sections.length < 4) return "too few sections";
  if (c.faq.length < 2) return "too few questions";
  if (words < 700) return `too short (${words} words)`;
  if (/saasfounder/i.test(c.sections.slice(0, -1).map((s) => s.body).join(" "))) return "brand mentioned too early";
  return null;
}

export type SeoContent = z.infer<typeof SeoContentSchema>;

const YEAR = new Date().getFullYear();

const COMMON = `Tu écris pour SaaSFounder (saasfounder.eu), qui aide des débutants (souvent jeunes, sans compétence technique) à créer un petit logiciel en ligne (SaaS) avec l'IA et à le vendre par abonnement.

Règles d'écriture :
- Longueur : une page complète d'environ 1 000 à 1 400 mots au total, en 5 ou 6 sections et 3 à 5 questions de FAQ.
- Français naturel, tutoiement, phrases courtes, concret. Pas de remplissage, pas de banalités qui pourraient s'appliquer à n'importe quel sujet : chaque paragraphe doit être spécifique au sujet de la page.
- N'invente AUCUN chiffre (taille de marché, statistiques, revenus garantis), aucune marque d'outil inexistante, aucun témoignage. Pour les prix, donne des fourchettes prudentes présentées comme des ordres de grandeur.
- Pas de promesse de gains. Reste honnête sur l'effort nécessaire.
- Nous sommes en ${YEAR}. Si tu cites une année (dans le titre ou le texte), c'est ${YEAR} ou ${YEAR + 1}, jamais une année passée.
- Format du champ "body" : Markdown léger uniquement. Paragraphes séparés par une ligne vide, listes avec "- " ou "1. ", gras avec **…**. Pas de titres dans "body" (le titre est dans "heading"), pas de tableaux, pas de liens.
- "title" : titre de page pour Google, précis, 60 caractères maximum (Google coupe après), sans le nom SaaSFounder ni année. Il répond à la recherche et annonce ce que la page a de concret (réponse, nombre, prix, conditions). Jamais « le guide étape par étape », « qui marchent vraiment », « ce soir ».
- "description" : méta-description de 120 à 150 caractères (pas plus) qui commence par la réponse à la question, puis dit ce que la page détaille. Ne répète pas le titre.
- La dernière section peut évoquer SaaSFounder (en une ou deux phrases, sauf si le sujet demande une section entière). Jamais ailleurs.`;

const BRIEF: Record<SeoFamily, (topic: string) => string> = {
  idees: (t) => `Sujet : des idées de SaaS (logiciels en ligne par abonnement) à créer pour les ${t}.
Contenu attendu :
- Les vrais problèmes du quotidien des ${t} (tâches répétitives, pertes de temps, pertes d'argent, outils mal adaptés), décrits précisément.
- 4 à 6 idées de SaaS distinctes pour eux : pour chacune, le problème réglé, les 3 fonctionnalités d'une première version, et une fourchette de prix mensuel plausible. Présente chaque idée en gras dans une liste ou un paragraphe.
- Comment valider l'idée et trouver les 10 premiers clients parmi les ${t} (où ils se trouvent, quoi leur dire).
- Les erreurs à éviter avec cette cible.
Titre suggéré dans l'esprit de : « ${FAMILIES.idees.pageTitle(t)} : X idées qui règlent de vrais problèmes ».`,
  application: (t) => `Sujet : créer une application (web) de ${t} sans savoir coder, avec l'IA.
Contenu attendu :
- À qui sert une application de ${t} et quel problème elle règle.
- Les fonctionnalités indispensables d'une première version (MVP), puis celles à garder pour plus tard.
- Les étapes concrètes pour la construire avec des outils de codage IA (décrire précisément ce qu'on demande à l'IA, la base de données, la connexion des utilisateurs, le paiement Stripe si pertinent, la mise en ligne).
- Comment la rentabiliser : modèle (abonnement, commission, paiement unique) et fourchette de prix plausible.
- Comment trouver les premiers utilisateurs.
Titre suggéré dans l'esprit de : « ${FAMILIES.application.pageTitle(t)} : le guide étape par étape ».`,
  argent: (t) => `Sujet : gagner de l'argent avec ${t}.
Contenu attendu :
- Les façons réalistes de gagner de l'argent avec ${t} (services, produits numériques, contenu, petit logiciel...), en précisant pour chacune l'effort, le délai avant les premiers euros et les limites.
- Par où commencer concrètement cette semaine.
- Comment passer d'un revenu ponctuel à un revenu récurrent (par exemple un abonnement ou un petit logiciel lié à ${t}).
- Les pièges et arnaques à éviter, et les obligations de base (déclarer ses revenus, statut de micro-entrepreneur en France).
Titre suggéré dans l'esprit de : « ${FAMILIES.argent.pageTitle(t)} : X méthodes réalistes ».`,
  glossaire: (t) => `Sujet : le terme « ${t} » (vocabulaire du SaaS, de l'IA, du développement ou du business en ligne).
Contenu attendu :
- Une définition simple en 2 ou 3 phrases, compréhensible par un lycéen, dans l'introduction.
- Comment ça marche, avec un exemple concret tiré d'un petit SaaS.
- Pourquoi c'est important quand on lance son SaaS, et comment s'en servir ou le mesurer.
- Les erreurs fréquentes ou confusions avec d'autres termes proches.
Titre suggéré dans l'esprit de : « ${FAMILIES.glossaire.pageTitle(t)} ».`,
  alternatives: (t) => `Sujet : les alternatives à ${t}.
Contenu attendu :
- Ce que fait ${t}, pour qui, et pourquoi des gens cherchent autre chose (prix, limites, complexité, langue, données hébergées hors d'Europe...). Reste factuel et mesuré : ne critique pas sans raison.
- 5 à 8 alternatives qui existent vraiment et que tu connais avec certitude (n'en invente aucune) : pour chacune, en gras, ce qu'elle fait de mieux, à qui elle convient et son modèle (gratuit, freemium, payant). Ne donne pas de prix exacts : les tarifs changent, invite à les vérifier sur le site de l'outil.
- Les options gratuites ou open source, s'il y en a.
- Comment choisir selon son profil (débutant, petite entreprise, créateur, budget serré).
- L'opportunité : les utilisateurs déçus de ${t} sont aussi un marché. Explique comment une alternative spécialisée pour une niche précise peut devenir un petit SaaS rentable.
Titre suggéré dans l'esprit de : « ${FAMILIES.alternatives.pageTitle(t)} (gratuites et payantes) ».`,
  comparatifs: (t) => `Sujet : le comparatif ${t}.
Contenu attendu :
- En deux phrases, ce que fait chacun des deux outils et à qui il s'adresse.
- Les vraies différences, point par point (prise en main, fonctionnalités clés, limites, intégrations, langue, modèle de prix). Présente-les en listes, pas en tableau. Ne donne pas de prix exacts : décris le modèle (gratuit, freemium, abonnement) et invite à vérifier les tarifs actuels.
- Lequel choisir selon le profil : débutant, freelance, petite équipe, projet de SaaS.
- Un verdict clair et nuancé, puis 2 ou 3 autres options à regarder.
- Ne cite que des fonctionnalités dont tu es certain ; si un point évolue souvent, dis-le.
Titre suggéré dans l'esprit de : « ${FAMILIES.comparatifs.pageTitle(t)} Le comparatif honnête ».`,
  guides: (t) => `Sujet : « ${t} ».
Lecteur : un débutant (souvent 16-30 ans, pas développeur) qui veut lancer son SaaS et a tapé cette question dans Google. Il veut une réponse claire et actionnable, pas de théorie.
Contenu attendu :
- Réponds directement à la question dès l'introduction, en deux ou trois phrases.
- Puis 4 sections concrètes : les étapes, les options possibles avec leurs avantages et limites, les erreurs à éviter, des exemples précis (situations, pas de faux témoignages ni de chiffres inventés). Pour une liste (« les 10 meilleures… »), donne vraiment le nombre d'éléments annoncé, chacun avec une explication utile.
- Dernière section, intitulée par exemple « Le raccourci : … avec SaaSFounder » : explique en 4 à 6 phrases comment SaaSFounder fait exactement ce que la question demande pour le lecteur, en t'appuyant uniquement sur la liste ci-dessous, et termine par l'invitation à faire le questionnaire gratuit de 2 minutes sur saasfounder.eu.
${PRODUCT}
Titre : très cliquable, reprend la question avec un bénéfice concret ou un nombre, 50 à 80 caractères maximum (ex. « Les 10 meilleures idées de SaaS à lancer en ${YEAR} (et comment choisir) », « Quel paiement choisir pour ton SaaS ? Stripe, PayPal… le comparatif »).`,
  jeunes: (t) => `Sujet : « ${t} ». C'est la question exacte que le lecteur a tapée dans Google : toute la page doit y répondre, à elle et à rien d'autre.
Lecteur : un jeune de 15 à 25 ans (collège, lycée, études, premier job), souvent sans capital ni diplôme, qui veut avancer vite. Il se méfie des vendeurs de rêve et veut du concret qu'il peut faire ce soir.
Contenu attendu :
- Dans l'introduction, réponds directement à cette question précise, franchement (y compris si la réponse est « c'est difficile », « c'est interdit » ou « c'est une arnaque »).
- Puis 4 ou 5 sections qui traitent vraiment le sujet « ${t} » : les étapes concrètes, les options possibles avec leurs limites, les erreurs à éviter, un plan d'action pour les 7 prochains jours. Les intertitres doivent reprendre les mots du sujet. Ne transforme PAS la page en liste générique de « façons de gagner de l'argent en ligne » si ce n'est pas la question posée : une page sur « comment créer un site gratuitement » explique comment créer un site gratuitement, une page sur « comment gérer son premier salaire » parle de gérer son salaire.
- Ne parle de pistes pour gagner de l'argent que si le sujet porte sur l'argent ; dans ce cas, pour chaque piste : quoi faire, le temps avant les premiers euros, un ordre de grandeur prudent, la limite.
- Règle à respecter pour les moins de 18 ans (Service Public, fiche F31627) : un mineur non émancipé ne peut PAS créer de micro-entreprise ni d'entreprise individuelle, même avec l'accord de ses parents. Dès 16 ans, il peut seulement créer une société à associé unique (EURL ou SASU) avec l'autorisation de ses parents, sans activité de commerçant. Un mineur émancipé peut être micro-entrepreneur (avec l'autorisation d'un juge pour une activité commerciale). Avant 16 ans, pas d'entreprise. Ne présente jamais la micro-entreprise comme une solution pour un mineur non émancipé, et si la question porte dessus, réponds-le dès l'introduction, le titre et la description.
- Si l'âge ou le statut compte (mineur, étudiant) : ce qu'il faut savoir sur l'autorisation parentale, la micro-entreprise, la déclaration des revenus ou l'ouverture d'un compte, en restant général et en renvoyant vers service-public.fr ou l'URSSAF pour les règles exactes. N'invente aucun seuil ni aucun chiffre légal.
- Dans la dernière section, fais le lien en deux ou trois phrases avec un petit logiciel par abonnement (SaaS) quand c'est naturel, et dis que SaaSFounder lui trouve une idée adaptée, le prompt qui construit son site avec l'IA et son plan pour trouver ses premiers clients, avec un questionnaire gratuit de deux minutes pour commencer.
Ton : direct, motivant mais honnête, tutoiement, comme un grand frère qui a déjà essayé. Pas de promesse de richesse.
Titre : reprend les mots-clés principaux du sujet « ${t} » (c'est ce que le lecteur a tapé), avec un bénéfice concret ou un nombre, 45 à 60 caractères. Il ne doit pas parler d'autre chose que du sujet (ex. pour « comment créer un site gratuitement » : « Créer un site gratuitement : 5 outils et la méthode pas à pas »).
Méta-description : donne la réponse courte au sujet, puis dit ce que le lecteur obtient.`,
};

/** For the "guides" family: what SaaSFounder actually does, to answer the question in the last section. */
const PRODUCT = `Ce que fait SaaSFounder (à utiliser uniquement dans la dernière section, sans rien inventer d'autre) :
- un questionnaire gratuit de 2 minutes, puis une idée de SaaS trouvée pour la personne (adaptée à son temps et à son objectif) ;
- le prompt de build complet qui fait construire le site par un outil d'IA (Claude Code, Lovable, Replit, Cursor, ChatGPT) : pages, comptes clients, paiements Stripe, mise en ligne ;
- un guide étape par étape : où coder, où héberger (Vercel), données et comptes (Supabase), paiements (Stripe), lancement ;
- un Pilote auto (en bêta) qui crée le dépôt GitHub et la base de données ;
- un tableau de revenus branché sur Stripe (MRR, abonnés, conseils sur le prix) ;
- un plan marketing de 30 jours avec des scripts de vidéos TikTok et Reels (selon la formule) ;
- un coach IA qui connaît le projet (selon la formule) ;
- garantie : satisfait ou remboursé si aucune vente après 48 h de méthode appliquée (sous conditions).`;

export async function writeSeoPage(family: SeoFamily, topic: string) {
  const response = await generateParsed({
    max_tokens: 12000,
    output_config: { effort: "low", format: betaZodOutputFormat(SeoContentSchema) },
    system: COMMON,
    messages: [{ role: "user", content: `${BRIEF[family](topic)}\n\nÉcris la page complète.` }],
  });
  if (!response) throw new Error("Claude not configured");
  const parsed = SeoContentSchema.safeParse(response.parsed_output);
  if (response.stop_reason === "refusal" || !parsed.success) {
    throw new Error(`unusable response (${response.stop_reason})`);
  }
  const content = { ...parsed.data, description: clip(parsed.data.description, 160) };
  // Off-topic check only where titles must repeat the reader's question (other
  // families use abbreviations or the tool names, which the check can't follow).
  const problem = qualityProblem(content, family === "jeunes" || family === "guides" ? topic : undefined);
  if (problem) throw new Error(`quality: ${problem}`);
  return { content, model: response.model };
}

function clip(text: string, max: number) {
  const t = text.trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}
