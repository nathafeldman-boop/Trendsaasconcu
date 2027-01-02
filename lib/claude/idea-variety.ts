// Left alone, the model gives almost everyone the same few ideas (invoice
// reminders first, then Vinted listings once Vinted was quoted as an example
// here). So no example niche is named in the rules any more: the code hands
// out the niche, the least used ones first, and the model only finds the idea.

export type Market = "b2b" | "b2c";

/** A niche and the word stems that reveal it in an idea already given. */
type Niche = readonly [name: string, stems: string];

const B2B: Niche[] = [
  ["les salons de tatouage", "tatou"],
  ["les barbiers et coiffeurs", "barbier|coiff"],
  ["les ongleries et esthéticiennes", "ongle|esthéti"],
  ["les profs particuliers", "prof particulier|profs particuliers|cours particulier"],
  ["les restaurants de quartier", "restaurant|restaurateur"],
  ["les food trucks", "food truck"],
  ["les photographes de mariage", "photograph"],
  ["les agents immobiliers", "immobili"],
  ["les clubs de sport amateurs", "club"],
  ["les boutiques Shopify", "shopify|boutique en ligne"],
  ["les DJ et organisateurs de soirées", "\\bdj\\b|soirée"],
  ["les auto-écoles", "auto-école|moniteur"],
  ["les artisans du bâtiment", "artisan|chantier|plombier|électricien"],
  ["les créateurs de formations en ligne", "formateur|formation"],
  ["les loueurs Airbnb et conciergeries", "airbnb|conciergerie|location courte"],
  ["les podcasteurs", "podcast"],
  ["les fleuristes", "fleurist"],
  ["les boulangeries et pâtisseries", "boulang|pâtiss"],
  ["les éleveurs et toiletteurs pour chiens", "toilett|éleveur"],
  ["les éducateurs canins", "éducateur canin|éducateurs canins|éducation canine"],
  ["les centres équestres", "équestre|cheval|chevaux"],
  ["les écoles de danse", "danse"],
  ["les professeurs de musique", "professeur de musique|professeurs de musique|école de musique"],
  ["les garages auto et moto", "garage|mécanicien"],
  ["les laveurs et detailers auto", "detailing|detailer|lavage auto"],
  ["les entreprises de nettoyage", "nettoyage|ménage"],
  ["les paysagistes et jardiniers", "paysagist|jardinier"],
  ["les déménageurs", "déménage"],
  ["les wedding planners", "wedding|mariage"],
  ["les salles d'escape game", "escape"],
  ["les campings et gîtes", "camping|gîte"],
  ["les bars et cafés", "\\bbars?\\b|\\bcafés?\\b"],
  ["les traiteurs", "traiteur"],
  ["les chefs à domicile", "chef à domicile|chefs à domicile"],
  ["les monteurs vidéo freelances", "monteur"],
  ["les agences de social media", "social media|community manager"],
  ["les graphistes indépendants", "graphist|logo"],
  ["les architectes d'intérieur", "architecte|décorat"],
  ["les vendeurs de bijoux et créations faites main", "bijou|fait main|etsy"],
  ["les friperies et boutiques de vêtements", "friperie|boutiques de vêtements"],
  ["les libraires indépendants", "librair"],
  ["les producteurs locaux et fermes", "producteur|ferme|maraîch"],
  ["les cavistes", "cavist|\\bvins?\\b"],
  ["les organisateurs de salons et d'événements", "événement|salon professionnel"],
  ["les associations locales", "association"],
  ["les espaces de coworking", "coworking"],
  ["les recruteurs indépendants", "recrut"],
  ["les traducteurs freelances", "traduct"],
  ["les syndics et gestionnaires de copropriété", "syndic|copropri"],
  ["les imprimeurs et boutiques de goodies", "imprim|goodies"],
  ["les loueurs de matériel", "location de matériel|loueur de matériel|loueurs de matériel"],
  ["les moniteurs de surf, de ski et de plongée", "surf|\\bski\\b|plongée"],
  ["les crèches et assistantes maternelles", "crèche|maternelle"],
  ["les guides touristiques", "guide touristique|guides touristiques|touris"],
  ["les VTC et taxis", "\\bvtc\\b|taxi"],
];

const B2C: Niche[] = [
  ["les étudiants qui préparent des oraux et des partiels", "étudiant|partiel|\\boral"],
  ["les lycéens qui préparent le bac", "lycée|\\bbac\\b"],
  ["les gamers et joueurs classés", "gamer|gaming|joueur"],
  ["les streamers débutants", "stream|twitch"],
  ["les petits youtubeurs", "youtub"],
  ["les créateurs TikTok débutants", "tiktok"],
  ["les petits influenceurs qui cherchent des collabs", "influenceu|collab"],
  ["les musiciens et beatmakers amateurs", "musicien|beatmaker|guitar"],
  ["les coureurs qui préparent une course", "cour(?:eur|se à pied)|running|marathon"],
  ["les passionnés de musculation", "muscu"],
  ["les fans de foot entre potes", "\\bfoot"],
  ["les propriétaires de chiens", "chien"],
  ["les jeunes parents", "parent|bébé"],
  ["les familles avec des ados", "ado\\b|ados\\b"],
  ["les colocataires", "coloc"],
  ["les jeunes qui cherchent un stage ou une alternance", "stage|alternance"],
  ["les candidats qui préparent un entretien", "entretien d'embauche|candidat"],
  ["les voyageurs à petit budget", "voyag"],
  ["les fans de cuisine rapide", "recette|cuisin"],
  ["les étudiants qui cuisinent pour pas cher", "repas|courses|cuisinent"],
  ["les amateurs de jardin et de plantes", "plante|jardin|potager"],
  ["les auteurs amateurs", "auteur|roman|écriv"],
  ["les joueurs de jeux de rôle", "jeu de rôle|jeux de rôle|maître du jeu"],
  ["les gens qui apprennent une langue", "langue|anglais"],
  ["les motards", "motard|\\bmotos?\\b"],
  ["les passionnés de voitures", "voiture"],
  ["les randonneurs", "rando"],
  ["les cyclistes", "cyclis|vélo"],
  ["les bricoleurs du dimanche", "bricol"],
  ["les gens qui rénovent leur logement", "rénov|travaux"],
  ["les fans de déco intérieure", "\\bdéco"],
  ["les gens qui veulent mieux s'habiller", "s'habiller|garde-robe|tenue"],
  ["les amateurs de photo au téléphone", "photo amateur|photos? (?:au|de) téléphone"],
  ["les couples qui cherchent des idées de sortie", "couple"],
  ["les familles qui gardent leurs souvenirs", "souvenir|album"],
  ["les jeunes qui apprennent à gérer leur budget", "budget|épargn"],
  ["les bénévoles et parents d'élèves", "bénévol|élèves"],
  ["les pratiquants de padel et de tennis", "padel|tennis"],
  ["les danseurs amateurs", "danseu"],
  ["les dessinateurs et illustrateurs amateurs", "dessin|illustrat"],
  ["les fans de couture et de tricot", "coutur|tricot"],
  ["les expatriés et futurs expatriés", "expatri"],
];

// Themes already handed out far too often, whatever the niche.
const WORN_OUT = /vinted|leboncoin|factur|impayé|relance/i;

function shuffle<T>(list: readonly T[]) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export type GivenIdea = { title: string; pitch: string; text: string };

export type Spark = { niche: string; neighbours: GivenIdea[] };

/** `count` niches, drawn from the least used ones among the ideas already given. */
export function drawSparks(given: GivenIdea[], market: Market | null, count = 1): Spark[] {
  const niches = market === "b2b" ? B2B : market === "b2c" ? B2C : [...B2B, ...B2C];
  const ranked = shuffle(niches)
    .map(([niche, stems]) => {
      const pattern = new RegExp(stems, "i");
      return { niche, neighbours: given.filter((idea) => pattern.test(idea.text)) };
    })
    .sort((a, b) => a.neighbours.length - b.neighbours.length);
  // A third of the list stays in play, so two visitors at the same minute rarely share a niche.
  const pool = shuffle(ranked.slice(0, Math.max(count, Math.ceil(ranked.length / 3))));
  return pool.slice(0, count);
}

const key = (title: string) =>
  title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/** True when this name was already given, or when the idea falls back on a worn-out theme. */
export function isRepeat(idea: { title: string; pitch: string; target: string; problem: string }, given: GivenIdea[], profile = "") {
  const title = key(idea.title);
  if (given.some((other) => key(other.title) === title)) return true;
  // Someone who named the theme themselves may of course get it.
  return WORN_OUT.test(`${idea.title} ${idea.pitch} ${idea.target} ${idea.problem}`) && !WORN_OUT.test(profile);
}

/** Every name taken goes in: a generation is too slow to count on a second try. The names and concepts the model must stay away from, as plain data. */
export function alreadyGiven(given: GivenIdea[], sparks: Spark[]) {
  const names = [...new Set(given.map((idea) => idea.title))].slice(0, 400);
  const close = [...new Set(sparks.flatMap((spark) => spark.neighbours.slice(0, 8)).map((idea) => `- ${idea.title} : ${idea.pitch}`))];
  return [
    names.length ? `Noms déjà pris (simple liste, ne les réutilise pas et n'en fais pas de variante) : ${names.join(", ")}.` : "",
    close.length ? `Concepts déjà donnés dans cette niche (trouve un autre problème à régler) :\n${close.join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}
