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
  {
    title: "Le « POV : de 0 à 712 € » + tuto numéroté",
    url: "https://www.instagram.com/reel/Dfm1IAksq1K/",
    platform: "Instagram",
    length: "46 s · concurrent firstmrr",
    why: "Un chiffre précis et une durée ultra courte (« en 40 secondes ») dès la 1re image : on reste pour voir si c'est vrai. Les étapes numérotées donnent l'impression que c'est facile à refaire.",
    timeline: [
      { at: "0–4,8 s", what: "Face caméra serré, mimiques de surprise, bandeau fixe en haut.", text: "POV : de 0 à 712 € en 40 secondes" },
      { at: "4,8–25 s", what: "Captures du site avec ta tête en petit en haut, un bandeau noir par étape toutes les 2–4 s.", text: "1) Tape le nom sur Google · 2) Clique sur Commencer · 3) Coche ce que tu aimes…" },
      { at: "25–44 s", what: "Suite des étapes en accéléré : l'idée, le prompt, le site construit par l'IA." },
      { at: "44–46 s", what: "Plan téléphone avec l'appel à commenter.", text: "Commente « IA » et je t'envoie le site" },
    ],
    rhythm: "4,8 s de face caméra, puis des étapes qui changent toutes les 2 à 4 secondes jusqu'à la fin.",
    remake: [
      "Accroche « POV : de 0 à X € en 40 secondes » avec un vrai chiffre.",
      "Filme saasfounder.eu étape par étape, un bandeau numéroté par étape. L'étape 1 est « Va sur saasfounder.eu », jamais « Tape le nom sur Google ».",
      "Garde ta tête en petit en haut de l'écran pendant le tuto (CapCut : Incrustation).",
      "Finis par « Commente IA et je t'envoie le site » : les commentaires boostent la vidéo, réponds avec l'adresse complète : saasfounder.eu.",
    ],
  },
  {
    title: "« Il a dévoilé sa technique » + MacBook face caméra",
    url: "https://www.instagram.com/reel/DfztC9MxWkM/",
    platform: "Instagram",
    length: "46 s · 3 coupes",
    why: "Un gain choc en titre et une petite incrustation de quelqu'un qui pointe vers le haut : on veut connaître la « technique ». Les sous-titres mot à mot gardent l'œil collé à l'écran.",
    timeline: [
      { at: "0–7 s", what: "Il tient un MacBook face caméra, titre avec le gain en haut, incrustation d'une personne qui pointe en bas à droite.", text: "IL A DÉVOILÉ SA TECHNIQUE" },
      { at: "7–35 s", what: "Face caméra, plans fixes, il raconte. Sous-titres gros, un ou deux mots à la fois." },
      { at: "35–46 s", what: "Capture plein écran de ChatGPT : la demande est tapée, la réponse défile." },
    ],
    rhythm: "Très peu de coupes : ce sont les sous-titres mot à mot qui donnent le rythme.",
    remake: [
      "Titre avec un gain précis + « il a dévoilé sa technique ».",
      "Sous-titres automatiques CapCut, gros, 1 à 2 mots à la fois.",
      "Termine sur l'écran : montre saasfounder.eu qui te donne ton idée et ton prompt.",
    ],
  },
  {
    title: "Le face caméra « Enregistre ça » + définitions à l'écran",
    url: "https://www.instagram.com/reel/DgslDQwoyTh/",
    platform: "Instagram",
    length: "87 s · 0 coupe · concurrent codunk",
    why: "Il parle directement au spectateur (« tu vas être… parce que t'es tombé dessus aujourd'hui »). Pas un seul plan coupé : ce sont les encarts à l'écran qui relancent l'attention toutes les 5 à 10 s.",
    timeline: [
      { at: "0–8 s", what: "Plan fixe face caméra, il pointe l'objectif, sous-titres mot à mot." },
      { at: "22–25 s", what: "Bandeau jaune « Enregistre ça » en haut." },
      { at: "25–43 s", what: "Encarts au centre : la question tapée dans une IA, puis une définition simple.", text: "SaaS = abonnement mensuel. Comme Spotify ou Netflix" },
      { at: "43–87 s", what: "Badge avec le site, il pointe vers le haut, rappel « enregistre » à la fin." },
    ],
    rhythm: "Un seul plan de 87 s. Le rythme vient des encarts et des gestes, pas du montage.",
    remake: [
      "Parle à « tu » dès la 1re phrase, face caméra, sans coupe.",
      "Toutes les 5–10 s, ajoute un encart : une capture, une définition, un chiffre.",
      "Mets un bandeau « Enregistre cette vidéo » : les enregistrements font monter la vidéo.",
    ],
  },
  {
    title: "Le tuto chronométré (« en moins de 66 secondes »)",
    url: "https://www.instagram.com/reel/Dg-g90qt9B0/",
    platform: "Instagram",
    length: "44 s · 16 coupes · concurrent buildblox",
    why: "Un objectif concret (« payer mes vacances ») + un chrono à l'écran : la tension monte, on reste pour voir si le temps est tenu. Les gains jour par jour à la fin servent de preuve.",
    timeline: [
      { at: "0–4,8 s", what: "Face caméra, il gesticule, titre en haut.", text: "Payer mes vacances avec [X] en moins de 66 secondes" },
      { at: "4,8–21 s", what: "Clavier + captures d'écran, chrono qui défile en haut, une étape numérotée par plan." },
      { at: "21–38 s", what: "Coupes toutes les 0,5 à 1 s : l'IA génère, on teste le résultat." },
      { at: "38–44 s", what: "Gains qui s'empilent ligne par ligne, puis l'appel à l'action.", text: "JOUR 1 : +127 € · JOUR 2 : +348 €…" },
    ],
    rhythm: "Lent au début, puis très rapide entre 20 et 35 s, final posé sur les chiffres.",
    remake: [
      "Accroche « [Objectif] avec un SaaS en moins de 60 secondes ».",
      "Ajoute un chrono en haut (CapCut : Texte → Minuteur) pendant tout le tuto.",
      "Accélère au milieu, puis finis sur des chiffres qui s'empilent.",
    ],
  },
  {
    title: "La feuille « Enregistre cette vidéo !! » + écran partagé",
    url: "https://www.instagram.com/reel/DhKbjnXg1mU/",
    platform: "Instagram",
    length: "56 s · concurrent firstmrr",
    why: "Une feuille écrite à la main tenue face caméra, c'est inhabituel et ça arrête le pouce. Le chiffre précis (« 734 € en 46 sec ») donne envie de voir la méthode.",
    timeline: [
      { at: "0–6,5 s", what: "Face caméra, elle tient une feuille manuscrite, titre en haut avec emojis.", text: "Comment gagner 734 € en 46 sec" },
      { at: "6,5–30 s", what: "Écran partagé : elle en haut avec la feuille, le site en bas. Une étape numérotée toutes les 2–3 s." },
      { at: "30–44 s", what: "L'IA écrit le code et coche les cases, elle reste en haut du cadre." },
      { at: "44–56 s", what: "Le site final en plein écran, puis elle montre son téléphone.", text: "Commente IA et je t'envoie le site" },
    ],
    rhythm: "6,5 s d'accroche, puis une coupe toutes les 2 à 3 secondes, final plus lent.",
    remake: [
      "Écris « Enregistre cette vidéo !! » sur une feuille et tiens-la face caméra.",
      "Écran partagé : toi en haut, saasfounder.eu en bas (CapCut : Incrustation, puis redimensionner).",
      "Un bandeau numéroté par étape, puis « Commente IA » à la fin.",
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
      "Jamais le nom du site dans la vidéo : les gens le demandent en commentaire. Réponds toujours « saasfounder.eu », avec le .eu, jamais le nom tout seul, et épingle ce commentaire si l'appli te le propose. En carrousel, écris saasfounder.eu en gros sur la dernière image.",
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
      "Vidéo : aucun nom de marque à l'image, et « saasfounder.eu » en description et en réponse aux commentaires. Carrousel : saasfounder.eu en gros sur la dernière image.",
      "Tu colles le lien de ta vidéo dans ton espace créateur dès qu'elle est en ligne, pour être payé.",
    ],
  },
];
