// Competitor videos broken down for the creator guide, plus free resources.
// Written once, by hand, from the videos' frames and cut timings: no API
// call at runtime, so the guide costs nothing to serve.

export type VideoBreakdown = {
  title: string;
  url: string;
  platform: "TikTok" | "Instagram";
  length: string;
  why: string;
  timeline: { at: string; what: string; text?: string }[];
  rhythm: string;
  remake: string[];
};

export const COMPETITOR_BREAKDOWNS: VideoBreakdown[] = [
  {
    title: "Le faux filtre + démo à l'écran",
    url: "https://www.tiktok.com/@lucy.trs0/video/7720168775919668502",
    platform: "TikTok",
    length: "54 s · 7 coupes",
    why: "Un visage déformé par un filtre arrête le pouce, et la phrase perso (« ton mec te quitte mais ta vie change… ») promet une histoire. Ensuite, la démo répond à la curiosité : on voit l'outil faire le travail.",
    timeline: [
      { at: "0–4,6 s", what: "Gros plan visage avec filtre gros yeux, une main qui bouge. Texte style Snapchat en bas.", text: "ton mec te quitte mais ta vie change…" },
      { at: "4,6–42 s", what: "L'écran de l'ordi filmé de près : l'outil pose les questions une par une (objectif, délai, prix, paiement, temps, automatisation). Les réponses se cliquent." },
      { at: "42–48 s", what: "Coupes rapides : le potentiel en € qui grimpe, la recherche d'idée, la création du logo, le choix du style." },
      { at: "48–54 s", what: "Plan large sur le site généré, tenu 5 s pour finir." },
    ],
    rhythm: "Un hook court et très proche, puis une démo calme en un seul bloc, puis 4 coupes rapides avant le résultat final.",
    remake: [
      "Hook 4 s : selfie avec un filtre drôle + une phrase perso en bandeau Snapchat.",
      "Filme ton écran sur saasfounder.eu : le questionnaire, question par question.",
      "Accélère la fin : ton idée qui apparaît, le prompt, le plan.",
      "Finis 4–5 s sur le résultat. Pas de nom de marque dans la vidéo : laisse les commentaires demander.",
    ],
  },
  {
    title: "Le faux selfie choqué + démo au doigt",
    url: "https://www.instagram.com/reel/DeumUWEokno/",
    platform: "Instagram",
    length: "31 s · 2 coupes",
    why: "« 18 ans que j'EXISTE et JE VOIS ÇA??? » : l'étonnement fait rester pour savoir quoi. Le doigt qui manipule le téléphone donne l'impression de le faire avec toi.",
    timeline: [
      { at: "0–3,6 s", what: "Selfie frontal, filtre cartoon, mimique de surprise. Bandeau noir en haut, gardé toute la vidéo.", text: "18 ans que j'EXISTE et JE VOIS ÇA???" },
      { at: "3,6–10 s", what: "Gros plan du téléphone tenu en main. Le doigt fait glisser un curseur : le revenu visé passe de 0 € à 19 360 €." },
      { at: "10–23 s", what: "Questions oui/non sous le doigt (premières ventes, sans se montrer, le faire à ta place), puis le potentiel en € qui grimpe." },
      { at: "23–31 s", what: "Écran « ta première vente peut tomber ce soir » + bouton, puis plan final sur la page de l'outil." },
    ],
    rhythm: "Très lent : 3 plans en 31 s. C'est le doigt et les chiffres qui bougent qui gardent l'attention, pas le montage.",
    remake: [
      "Choisis une accroche d'étonnement (« X ans et je découvre ça »).",
      "Filme ton téléphone en main sur saasfounder.eu, le doigt dans le cadre.",
      "Montre un chiffre qui grimpe à l'écran : c'est le moment le plus regardé.",
      "Garde le même bandeau du début à la fin pour relier le hook à la démo.",
    ],
  },
  {
    title: "La réaction en incrustation + démo",
    url: "https://www.instagram.com/reel/DgWhInJM0xS/",
    platform: "Instagram",
    length: "36 s · 8 coupes",
    why: "Le visage filtré accroche, et l'incrustation d'une vraie personne qui parle donne confiance. La fin en coupes très rapides donne une sensation de « c'est déjà fini, je revois ».",
    timeline: [
      { at: "0–2,9 s", what: "Selfie filtré, toi en petit en bas à gauche, bandeau blanc en haut qui donne le sujet." },
      { at: "2,9–12,6 s", what: "Téléphone posé sur le canapé : une vidéo Insta, puis le menu de partage. Le doigt pointe, l'incrustation parle." },
      { at: "12,6–31 s", what: "Les questions de l'outil, une par écran : revenu visé (0 € → 15 123 €), automatiser avec l'IA, première vente, paiements, temps. Puis le potentiel." },
      { at: "31–36 s", what: "6 coupes de 0,5 à 1,5 s : logo, barre d'adresse, page de l'outil. Fin sur un chiffre." },
    ],
    rhythm: "Plans de 3 à 5 s au milieu, puis accélération brutale sur les 5 dernières secondes.",
    remake: [
      "Tourne-toi en réaction (CapCut : Incrustation) en bas à gauche.",
      "Montre saasfounder.eu au téléphone, une question par plan, avec le texte de la question au centre.",
      "Garde 3–5 s par écran, puis enchaîne 5 coupes ultra rapides à la fin.",
      "Finis sur un chiffre : le potentiel, ou ce que tu as gagné.",
    ],
  },
];

export const HOOK_BANK = [
  "« 7 ans au SMIC et je découvre ça que maintenant »",
  "« 18 ans que j'existe et je vois ça que maintenant ??? »",
  "« Depuis quand Elon Musk autorise ça »",
  "« Depuis quand Yomi Denzel autorise ça »",
  "« 27 ans de prison et je découvre ça »",
  "« Ton mec te quitte mais ta vie change… »",
  "« J'ai demandé à une IA de me trouver un business »",
  "« POV : t'as 17 ans et ton site encaisse pendant que t'es en cours »",
  "« Personne ne parle de ce site… »",
  "« Si t'as un téléphone, regarde ça avant 2027 »",
  "« Mon prof d'éco ne m'a jamais appris ça »",
  "« Le site que les profs de business ne veulent pas que tu connaisses »",
  "« J'ai testé de créer un business en 2 minutes »",
  "« Ma mère pense que je joue sur mon téléphone »",
  "« Comment j'ai trouvé mon idée de business en tapant 4 réponses »",
];

export const SCRIPTS = [
  {
    name: "Le faux filtre (15–30 s)",
    lines: [
      "0–3 s : selfie avec filtre + accroche en bandeau.",
      "3–20 s : l'écran, le questionnaire, une réponse par seconde (accélère en montage).",
      "20–25 s : le chiffre qui grimpe / l'idée qui apparaît, en zoom.",
      "Fin : tiens le résultat 2–3 s. Rien d'autre.",
    ],
  },
  {
    name: "La réaction (20–35 s)",
    lines: [
      "0–3 s : ta tête choquée en gros plan + accroche.",
      "3–25 s : l'écran en grand, toi en incrustation qui réagis (« attends… », « il m'a trouvé quoi là ? »).",
      "25–30 s : coupes rapides sur le résultat.",
    ],
  },
  {
    name: "Le tuto rapide (15 s)",
    lines: [
      "0–3 s : le problème ou la tendance (jamais le produit).",
      "3–12 s : la manip en accéléré, texte à l'écran à chaque étape.",
      "12–15 s : le résultat zoomé.",
    ],
  },
];

export const RESOURCE_SECTIONS: { title: string; items: string[] }[] = [
  {
    title: "Tourner et monter (gratuit)",
    items: [
      "CapCut (gratuit) : Vitesse ×1,5 à ×3 sur la démo, « Incrustation » pour ta tête en réaction, « Texte → Modèles » pour le bandeau style Snapchat.",
      "Filtre gros yeux / visage drôle : directement dans les effets TikTok, Instagram ou Snapchat, puis importe la vidéo dans CapCut.",
      "Enregistrement d'écran : intégré à l'iPhone (Centre de contrôle) et à Android (raccourcis rapides). Ou filme l'écran avec un 2e téléphone, ça marche aussi bien.",
      "Effort réaliste : 30 s à tourner, 15 min de montage. Pas besoin de plus.",
    ],
  },
  {
    title: "Les règles qui font les vues",
    items: [
      "Hook dans les 3 premières secondes, sur le problème ou la tendance, jamais sur le produit.",
      "Jamais le nom du site dans la vidéo : les gens le demandent en commentaire. Réponds avec le NOM du site (pas le lien) et épingle ce commentaire.",
      "Un seul format par vidéo. Mélanger deux formats = flop.",
      "Re-tourne à chaque fois. L'algo coupe une vidéo dont plus des 3/4 ont déjà été postés : réutiliser 2 s, oui ; reposter le même fichier, non.",
      "Une vidéo perce ? Fais-en 3 variantes (même structure, nouvelle accroche, nouveau tournage).",
      "Lis tous les commentaires : « mais c'est payant ?! » veut dire que ta vidéo marche.",
    ],
  },
  {
    title: "Ton compte",
    items: [
      "Un seul compte focus au début : 2 vidéos par jour sur un compte > 1 vidéo sur cinq comptes.",
      "Compte neuf : chauffe-le 2–3 jours (regarde et like des vidéos business / argent / IA) avant de poster.",
      "Photo perso, pas de logo de marque, une identité et un format par compte.",
      "Rythme : J1–J3 une vidéo par jour pour roder ton hook, puis 2 par jour.",
      "Instagram convertit environ 2× mieux que TikTok : poste sur les deux.",
    ],
  },
  {
    title: "Trouver des idées gratuitement",
    items: [
      "TikTok Creative Center (gratuit, ads.tiktok.com/business/creativecenter) : sons et hashtags qui montent en ce moment en France.",
      "La barre de recherche TikTok : tape « business ia », « argent en ligne », « side hustle » et regarde les vidéos des 7 derniers jours.",
      "Le catalogue « Formats viraux » de SaaSFounder : chaque format décortiqué seconde par seconde.",
      "Les commentaires de tes vidéos et de celles des concurrents : chaque question est une idée de vidéo.",
    ],
  },
  {
    title: "Avant de poster (checklist)",
    items: [
      "Le hook tient en 3 secondes et se lit sans le son.",
      "Le texte à l'écran est gros, en haut ou au centre, pas caché par les boutons de l'appli.",
      "La vidéo fait 15 à 35 s.",
      "Aucun nom de marque ni lien dans la vidéo.",
      "Tu colles le lien de ta vidéo dans ton espace créateur dès qu'elle est en ligne, pour être payé.",
    ],
  },
];
