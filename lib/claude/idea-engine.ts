import "server-only";
import { z } from "zod";
import { alreadyGiven, drawSparks, type GivenIdea, type Market } from "@/lib/claude/idea-variety";
import type { SaasIdea } from "@/lib/espace/ideas";
import { LIBRARY } from "@/lib/library/saas";
import type { VideoNiche } from "@/lib/library/video-formats";
import niches from "@/lib/library/video-niches.json";

// How an idea is chosen: start from signals we really have (niches whose apps
// get views, SaaS whose revenue is published), write several candidates, score
// each on nine filters, and only give one that no filter kills.

const FILTERS = ["tension", "frequence", "argent", "retention", "distribution", "timing", "espace", "defense", "faisable"] as const;
/** A zero here sinks the idea whatever the rest. */
const DEADLY = ["frequence", "argent", "retention", "defense", "faisable"] as const;
const MIN_TOTAL = 12;

const score = z.number().describe("0, 1 ou 2");
const Candidate = z.object({
  title: z.string(),
  pitch: z.string().describe("15 mots au plus"),
  moment: z.string().describe("Qui, à quel moment de sa semaine, ressent quoi"),
  paye_deja: z.string().describe("Ce que la cible paie ou perd déjà pour ce problème"),
  perd_en_partant: z.string().describe("Ce qu'elle perd si elle se désabonne au 3e mois"),
  contre_chatgpt: z.string().describe("Ce que ChatGPT gratuit ne fait pas à sa place"),
  autopsie: z.string().describe("De quoi l'idée mourrait en 3 mois"),
  notes: z.object(Object.fromEntries(FILTERS.map((f) => [f, score])) as Record<(typeof FILTERS)[number], typeof score>),
});
const Full = z.object({
  candidat: z.number().describe("Numéro du candidat retenu, à partir de 1"),
  title: z.string(),
  pitch: z.string(),
  target: z.string(),
  problem: z.string(),
  price_per_month: z.number(),
  mvp: z.array(z.string()),
  why_you: z.string(),
  build_time: z.string(),
  first_customers: z.string(),
  pay_today: z.string(),
  why_stay: z.string(),
  vs_ai: z.string(),
});
export const EngineSchema = z.object({ candidats: z.array(Candidate), retenues: z.array(Full) });

export const IDEA_METHOD = `# Ta méthode
1. Écris des candidats à partir des signaux fournis. Prends-les comme point de départ, sans jamais copier un produit : transpose ce qui marche à un public que personne ne sert bien, ou à la France quand ça n'existe qu'ailleurs.
2. Note chaque candidat de 0 à 2 sur neuf filtres, sévèrement (2 = évident pour n'importe qui, 1 = défendable, 0 = non) :
- tension : une émotion précise, à un moment précis de la journée.
- frequence : la douleur revient chaque semaine (2) ; une fois par an ou une fois dans la vie = 0 (mariage, déménagement, examen unique, vente d'un objet).
- argent : la cible paie déjà pour s'en sortir, même mal, ou perd une somme visible.
- retention : au 3e mois, elle perd quelque chose en partant : son historique, ses clients, une page en ligne, des données qui s'accumulent.
- distribution : compris en 3 secondes, et de quoi faire 30 vidéos.
- timing : quelque chose a changé récemment qui le rend possible ou urgent.
- espace : un public que les concurrents servent mal.
- defense : ChatGPT gratuit ne suffit pas. « L'IA écrit un texte à ta place » = 0. Il faut une mémoire, un suivi, un partage, un document officiel ou un résultat qui se met à jour.
- faisable : un débutant le construit avec Lovable en quelques semaines. Zéro si l'idée a besoin de lire WhatsApp, Instagram, des SMS, une banque ou un logiciel fermé, de surveiller automatiquement d'autres sites, d'une base de données qu'il n'a pas, ou de beaucoup de monde des deux côtés pour servir à quelque chose.
3. Jette tout candidat avec un 0 en frequence, argent, retention, defense ou faisable. Améliore ceux qui restent en réparant ce qui les tuerait (autopsie).
4. Retiens les meilleurs et écris-les en entier.

# Ce qui fait une bonne idée ici
- Un client précis qu'on sait où trouver, et qui dirait « il me faut ça » en lisant une phrase.
- Un résultat qu'on voit dès la première minute, puis une raison de revenir chaque semaine.
- Un usage simple et sérieux. Pas de gadget : ni quiz, ni défi, ni classement, ni jeu, ni « score » qu'on regarde une fois.
- Un prix que la cible trouve petit face à ce qu'elle gagne : 19 à 79 € par mois pour des pros, 5 à 15 € pour des particuliers.

# Comment tu l'écris
- Des mots de tous les jours : un ado de 15 ans comprend la phrase « pitch » du premier coup. Elle dit qui, et ce que ça change pour lui. Vocabulaire interdit : optimiser, centraliser, solution, plateforme, dashboard, workflow.
- « title » : un nom inventé, 1 à 2 mots, facile à dire, jamais une marque existante.
- « problem » : la scène réelle, en deux phrases.
- « mvp » : 3 à 5 fonctions de quelques mots, la première étant celle qui donne le résultat.
- « why_you » : une phrase qui relie l'idée à ses réponses, sans dire qu'il connaît la niche s'il ne l'a pas dit.
- « build_time » : une durée seule, 4 mots au plus, comme « 2 à 3 semaines ».
- « first_customers » : où trouver les 10 premiers et quoi leur montrer, en deux phrases.
- « pay_today », « why_stay », « vs_ai » : une phrase courte chacune, adressée à lui : ce que ses clients paient ou perdent déjà, pourquoi ils restent, ce que ChatGPT ne fait pas.
- N'invente aucun chiffre de marché, aucun témoignage, aucune loi. Ne cite pas les signaux ni leurs chiffres dans l'idée.
- Application web seulement. Pas de santé, ni d'activité réglementée, ni de conseil financier.
- Français, phrases courtes. Jamais « vous » : tu tutoies ton lecteur, et tu parles de ses futurs clients à la troisième personne (« les boulangers », « il », « ils »), dans « pitch » et « problem » aussi.
- Déjà donné à trop de monde, interdit sauf s'il le demande lui-même : Vinted et revente, relance de factures ou de devis, générateur de factures, prise de rendez-vous générique, CRM générique, liste de tâches.`;

function sample<T>(list: readonly T[], count: number) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

/** The signals of one draw: real views, published revenue, and publics rarely given. */
export function ideaSignals(given: GivenIdea[], market: Market | null, universe: string | null) {
  const views = (n: VideoNiche) => n.formats.flatMap((f) => f.examples).reduce((sum, e) => sum + e.views, 0);
  const viral = sample(niches as unknown as VideoNiche[], 10).map((n) => `- ${n.name} : des vidéos sur ${n.apps.slice(0, 3).join(", ")} totalisent ${Math.round(views(n) / 100_000) / 10} M de vues`);
  const money = sample(LIBRARY, 7).map((s) => `- ${s.name}${s.french ? " (français)" : ""} : ${s.what} Clients : ${s.audience}. ${s.revenue}. Pourquoi ça marche : ${s.why}`);
  const sparks = drawSparks(given, market, 8);
  return [
    `# Signaux\nCe qui attire l'attention en vidéo :\n${viral.join("\n")}`,
    `Ce qui gagne déjà de l'argent (revenus publiés) :\n${money.join("\n")}`,
    universe ? `Univers qu'il a choisi, à respecter pour tous les candidats : ${universe}` : `Publics peu servis, où piocher :\n${sparks.map((s) => `- ${s.niche}`).join("\n")}`,
    alreadyGiven(given, universe ? [] : sparks),
  ].join("\n\n");
}

/** The kept ideas that no filter kills, best first. `strict` off: the best ones anyway. */
export function keptIdeas(raw: unknown, strict = true): SaasIdea[] {
  const parsed = EngineSchema.safeParse(raw);
  if (!parsed.success) return [];
  return parsed.data.retenues
    .map(({ candidat, pay_today, why_stay, vs_ai, ...idea }) => {
      const notes = parsed.data.candidats[candidat - 1]?.notes;
      const total = notes ? FILTERS.reduce((sum, f) => sum + Math.min(2, Math.max(0, notes[f])), 0) : 0;
      const alive = Boolean(notes) && total >= MIN_TOTAL && DEADLY.every((f) => notes![f] >= 1);
      return { idea: { ...idea, proof: { pay_today, why_stay, vs_ai } }, total, alive };
    })
    .filter((k) => k.idea.mvp.length > 0 && (k.alive || !strict))
    .sort((a, b) => b.total - a.total)
    .map((k) => k.idea);
}
