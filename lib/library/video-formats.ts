// The video formats that keep coming back in the most viewed TikToks about
// SaaS and apps. Written by hand from the videos themselves; which niche uses
// which format, with the real videos, is in lib/library/video-niches.json.

export type VideoFormat = {
  name: string;
  /** What you see, in one line. */
  what: string;
  why: string;
  /** How to shoot it, in order. */
  steps: string[];
  /** On-screen sentence to adapt; {quoi} is replaced by the niche's subject (fillHook). */
  hooks: string[];
  face: boolean;
};

export const VIDEO_FORMATS = {
  choc: {
    name: "Le visage choqué",
    what: "Un selfie, une tête surprise et une phrase choc écrite à l'écran.",
    why: "On voit l'émotion avant de savoir pourquoi : on reste pour comprendre.",
    steps: [
      "Filme-toi de près, 3 secondes, main sur la bouche ou yeux grands ouverts.",
      "Écris une phrase choc en haut de l'écran, 8 mots maximum.",
      "Coupe net et montre ton app en train de le faire, 5 à 10 secondes.",
      "Finis sur le résultat, sans dire le nom de l'app : laisse les gens demander.",
    ],
    hooks: ["Attends, ça existe vraiment pour {quoi} ???", "Pourquoi personne ne m'a parlé de ça pour {quoi}"],
    face: true,
  },
  incrustation: {
    name: "Toi devant l'écran",
    what: "Ton app en plein écran, et toi découpé devant en bas qui réagis ou qui expliques.",
    why: "On voit le produit et une vraie personne en même temps : ça donne confiance.",
    steps: [
      "Enregistre l'écran de ton app pendant que tu l'utilises.",
      "Filme-toi en train de réagir, sur un fond simple.",
      "Dans CapCut : Incrustation, puis Supprimer l'arrière-plan. Place-toi en bas.",
      "Montre du doigt le moment important et garde un titre en haut du début à la fin.",
    ],
    hooks: ["Regarde ce que cette app fait pour {quoi}", "Je te montre comment je gère {quoi} maintenant"],
    face: true,
  },
  ecran: {
    name: "La démo d'écran",
    what: "Seulement l'écran de l'app ou de l'ordinateur, avec un texte qui guide.",
    why: "On comprend ce que fait l'outil en quelques secondes, et tu n'as pas à te montrer.",
    steps: [
      "Commence par le résultat final, 2 secondes.",
      "Reviens au début et enregistre ton écran, une action par plan.",
      "Accélère tous les temps morts et zoome sur le bouton que tu touches.",
      "Ajoute une phrase courte par étape et finis sur le résultat.",
    ],
    hooks: ["L'app que j'aurais voulu avoir plus tôt pour {quoi}", "Je ne galère plus avec {quoi} depuis ça"],
    face: false,
  },
  main: {
    name: "Le téléphone en main",
    what: "L'app filmée sur un vrai téléphone ou un vrai ordinateur, avec le doigt dans le cadre.",
    why: "Ça ressemble à un ami qui te montre son téléphone, pas à une pub.",
    steps: [
      "Tiens ton téléphone dans une main et filme avec un autre, de près.",
      "Fais défiler l'app avec le pouce, lentement.",
      "Garde le même texte à l'écran du début à la fin.",
      "Arrête-toi sur l'écran le plus surprenant : le score, le chiffre ou la photo.",
    ],
    hooks: ["Mon pote m'a montré ça pour {quoi}", "J'ouvre cette app tous les matins pour {quoi}"],
    face: false,
  },
  pov: {
    name: "Le POV",
    what: "Tu joues une situation que tout le monde a vécue, avec « POV » ou une phrase en haut.",
    why: "Les gens se reconnaissent et l'envoient à un ami.",
    steps: [
      "Choisis un moment gênant ou drôle que ton client vit chaque semaine.",
      "Joue-le en un seul plan, sans parler, sur un son du moment.",
      "Écris la situation en haut, en une phrase.",
      "Fais apparaître ton app à la fin, comme si c'était normal.",
    ],
    hooks: ["POV : tu ne te prends plus la tête avec {quoi}", "POV : tu découvres ça pour {quoi} trop tard"],
    face: true,
  },
  sketch: {
    name: "Le sketch",
    what: "Une petite scène jouée à deux personnages, ou toi qui joues les deux.",
    why: "On regarde jusqu'au bout pour la chute, et l'app arrive au milieu de l'histoire.",
    steps: [
      "Écris 4 répliques : le problème, la question, la réponse, la chute.",
      "Filme chaque personnage à part, en changeant de côté ou de haut.",
      "Ajoute des sous-titres : beaucoup de gens regardent sans le son.",
      "L'app est la réponse, montrée 2 secondes, puis tu finis sur la blague.",
    ],
    hooks: ["Quand ton pote te parle encore de {quoi}", "Moi qui explique {quoi} à ma mère"],
    face: true,
  },
  avantapres: {
    name: "L'avant / après",
    what: "Deux images : le problème d'abord, le résultat ensuite.",
    why: "La preuve se voit sans explication, et on revoit la vidéo pour comparer.",
    steps: [
      "Montre l'avant tout de suite, en gros plan, 2 secondes.",
      "Coupe pile sur le temps fort du son.",
      "Montre l'après avec exactement le même cadrage.",
      "Ajoute l'écran de ton app entre les deux si on ne comprend pas comment.",
    ],
    hooks: ["{quoi} : avant et après", "Je ne pensais pas que ça changerait autant de choses"],
    face: false,
  },
  vie: {
    name: "Le texte sur un moment de vie",
    what: "Un plan simple de toi ou de ton quotidien, avec un texte qui raconte.",
    why: "Le temps de lire le texte, la vidéo a déjà tourné une ou deux fois.",
    steps: [
      "Filme 5 à 7 secondes : toi au bureau, dans la voiture, en train de marcher.",
      "Écris une histoire courte de 2 à 4 lignes, avec un détail précis.",
      "Coupe la vidéo juste un peu trop tôt pour qu'on la relise.",
      "Mets ton app dans la dernière ligne ou en premier commentaire.",
    ],
    hooks: ["J'ai arrêté de galérer avec {quoi} le jour où…", "Le truc que je fais chaque soir pour {quoi}"],
    face: true,
  },
  facecam: {
    name: "Le face caméra",
    what: "Tu parles à la caméra, avec de gros sous-titres.",
    why: "Une personne qui regarde droit dans les yeux et donne une info utile, ça se garde.",
    steps: [
      "Commence par l'info la plus forte, jamais par « Salut ».",
      "Une idée par phrase, et coupe tous les silences.",
      "Sous-titres automatiques, gros, au milieu de l'écran.",
      "Montre ton app à l'écran quand tu en parles, puis finis par une question.",
    ],
    hooks: ["3 erreurs que tout le monde fait avec {quoi}", "Personne ne te dit ça sur {quoi}"],
    face: true,
  },
  tuto: {
    name: "Le tuto étape par étape",
    what: "Étape 1, étape 2, étape 3 : on suit et on peut refaire.",
    why: "Les gens l'enregistrent pour plus tard, et TikTok pousse les vidéos enregistrées.",
    steps: [
      "Montre le résultat fini dans les 2 premières secondes.",
      "Numérote les étapes à l'écran, 5 maximum.",
      "Une étape = un plan de 2 à 4 secondes.",
      "Finis par « enregistre pour ne pas l'oublier ».",
    ],
    hooks: ["{quoi} en 3 étapes", "Fais ça ce soir pour {quoi}"],
    face: false,
  },
  liste: {
    name: "La liste",
    what: "Plusieurs apps ou astuces à la suite, la tienne au milieu.",
    why: "On reste pour voir toute la liste, et ton app a l'air d'un conseil.",
    steps: [
      "Choisis un titre avec un nombre : 3, 5 ou 7.",
      "Mets ton app en 2e ou 3e position, jamais en premier.",
      "Garde 2 à 3 secondes par élément, avec son nom à l'écran.",
      "Garde le meilleur pour la fin et annonce-le dès le début.",
    ],
    hooks: ["5 apps qui changent tout pour {quoi}", "Les apps que je garderais pour {quoi}"],
    face: false,
  },
  carrousel: {
    name: "Le carrousel photo",
    what: "Des images à faire défiler, avec un texte sur chacune.",
    why: "Chaque glissement compte comme du temps passé, et c'est rapide à faire.",
    steps: [
      "La 1re image pose la question ou montre le résultat.",
      "Une seule idée par image, 5 à 7 images.",
      "Mets une capture de ton app à l'avant-dernière.",
      "Finis par une image à enregistrer : résumé ou liste.",
    ],
    hooks: ["Tout ce que j'aurais voulu savoir sur {quoi}", "{quoi} : fais défiler"],
    face: false,
  },
  test: {
    name: "J'ai testé pour toi",
    what: "Tu essaies l'app en vrai et tu montres si ça marche.",
    why: "Tout le monde veut connaître le verdict avant d'essayer.",
    steps: [
      "Pose le défi dans la première phrase.",
      "Montre le test en vrai, avec les ratés.",
      "Fais monter le doute juste avant le résultat.",
      "Donne ton verdict honnête, avec un point négatif.",
    ],
    hooks: ["J'ai testé l'IA pour {quoi}, voilà le résultat", "Je teste cette app pour {quoi} pendant 7 jours"],
    face: true,
  },
  resultat: {
    name: "Le chiffre qui surprend",
    what: "Un score, un montant ou un classement affiché en gros dans l'app.",
    why: "Un chiffre précis donne envie de connaître le sien.",
    steps: [
      "Affiche le chiffre dès la première seconde, en gros plan.",
      "Réagis, ou écris ce que tu en penses.",
      "Reviens en arrière pour montrer d'où il vient.",
      "Demande aux gens leur chiffre en commentaire. N'affiche que de vrais chiffres.",
    ],
    hooks: ["Mon score pour {quoi} m'a calmé", "Et toi, ton score pour {quoi} ?"],
    face: false,
  },
  rue: {
    name: "Le micro-trottoir",
    what: "Tu poses une question à des inconnus ou à un ami, dans la vraie vie.",
    why: "La réponse est imprévisible, donc on reste.",
    steps: [
      "Prépare une seule question, courte et un peu osée.",
      "Demande l'accord des gens avant de publier.",
      "Garde les 3 meilleures réponses et mets la plus forte en premier.",
      "Fais essayer ton app à la dernière personne et filme sa réaction.",
    ],
    hooks: ["Je demande à des inconnus : {quoi}, ça te prend combien de temps ?", "Le plus dur avec {quoi}, c'est quoi pour toi ?"],
    face: true,
  },
  routine: {
    name: "La journée avec moi",
    what: "Des petits plans de ta journée, l'app en fait partie.",
    why: "On suit une vie, pas une pub, et l'app paraît naturelle.",
    steps: [
      "Filme 8 à 12 plans très courts dans ta journée.",
      "Écris l'heure ou l'étape sur chaque plan.",
      "Montre ton app une seule fois, au bon moment.",
      "Garde la même lumière et une musique calme.",
    ],
    hooks: ["Une journée où je m'occupe vraiment de {quoi}", "Ma routine pour {quoi}"],
    face: true,
  },
  visuel: {
    name: "Le beau visuel",
    what: "Une création, une animation ou un rendu qui se suffit à lui-même.",
    why: "C'est beau ou étrange : on regarde en boucle et on demande comment c'est fait.",
    steps: [
      "Montre le rendu le plus fort en plein écran, sans intro.",
      "Enchaîne 3 à 5 rendus sur le rythme de la musique.",
      "Écris juste une phrase, ou rien.",
      "Donne le nom de l'outil en commentaire quand on te le demande.",
    ],
    hooks: ["Fait avec une IA en 2 minutes", "Dis-moi que ce n'est pas réel"],
    face: false,
  },
  message: {
    name: "La fausse conversation",
    what: "Une discussion par messages qui avance à l'écran.",
    why: "On lit jusqu'à la dernière bulle pour connaître la fin.",
    steps: [
      "Écris 6 à 10 messages courts, le premier doit déjà intriguer.",
      "Fais apparaître les messages un par un, une seconde chacun.",
      "Mets la capture de ton app comme une réponse dans la discussion.",
      "Coupe juste après la chute. N'invente pas un faux témoignage client.",
    ],
    hooks: ["Il m'a demandé comment je faisais pour {quoi}", "Lis jusqu'au bout"],
    face: false,
  },
  duel: {
    name: "Payant contre gratuit",
    what: "Deux personnes côte à côte : l'une donne l'outil connu et payant, l'autre l'alternative.",
    why: "On attend chaque réponse, et on enregistre la liste à la fin.",
    steps: [
      "Mets-toi à deux, ou filme-toi deux fois, avec « Payant » et « Gratuit » écrits au-dessus.",
      "L'un dit un outil connu, l'autre répond avec une alternative, sans pause.",
      "Fais 5 à 7 échanges et glisse ton app au milieu.",
      "Ne dis « gratuit » que si ton app a vraiment une version gratuite.",
    ],
    hooks: ["Payant ou gratuit : {quoi}", "Arrête de payer trop cher pour {quoi}"],
    face: true,
  },
  deballage: {
    name: "Le déballage",
    what: "On ouvre un colis, un sac ou un pack devant la caméra.",
    why: "On veut voir ce qu'il y a dedans, donc personne ne part avant la fin.",
    steps: [
      "Commence les mains déjà sur le colis, sans présentation.",
      "Garde le meilleur pour la fin et annonce-le au début.",
      "Laisse le vrai son : papier, carton, réaction.",
      "Montre ton app juste après : le prix, la valeur ou le suivi de ce que tu as reçu.",
    ],
    hooks: ["Je l'ai eu grâce à une app et je ne m'attendais pas à ça", "J'ouvre ça avec vous"],
    face: false,
  },
  dessin: {
    name: "Le personnage animé",
    what: "Un dessin, une mascotte ou un personnage créé par IA joue la scène.",
    why: "Ça se remarque tout de suite dans le fil, et tu peux en faire une série.",
    steps: [
      "Crée un seul personnage et garde-le dans toutes tes vidéos.",
      "Fais-lui vivre le problème de ton client, en 10 à 20 secondes.",
      "Une phrase courte par plan, écrite à l'écran.",
      "Finis sur une question ou un « partie 2 ».",
    ],
    hooks: ["Quand il découvre une app pour {quoi}…", "Partie 1 : il galère avec {quoi}"],
    face: false,
  },
  extrait: {
    name: "L'extrait qui tombe bien",
    what: "Le moment fort d'une discussion ou d'une histoire, coupé et sous-titré.",
    why: "On arrive au milieu d'une phrase forte et on veut la suite.",
    steps: [
      "Enregistre une vraie discussion de 10 minutes sur ton sujet.",
      "Garde seulement les 20 à 40 secondes les plus fortes.",
      "Commence par la phrase choc, avec un titre fixe en haut.",
      "N'utilise que tes images ou celles que tu as le droit de reprendre.",
    ],
    hooks: ["Ce qu'il dit sur {quoi} m'a fait réfléchir", "Écoute bien la fin"],
    face: true,
  },
  metier: {
    name: "Le métier filmé de près",
    what: "Des mains ou une personne au travail, en gros plan.",
    why: "Un geste bien fait se regarde jusqu'au bout, même sans parler.",
    steps: [
      "Trouve quelqu'un du métier que ton app aide et demande à le filmer.",
      "Filme le geste de près, avec le vrai son.",
      "Écris une phrase simple : le prix, le temps passé ou l'erreur à éviter.",
      "Montre ton app 2 secondes, au moment où elle sert vraiment.",
    ],
    hooks: ["Combien tu paierais pour ça ?", "Ce que personne ne voit derrière {quoi}"],
    face: false,
  },
  terrain: {
    name: "Sur le terrain",
    what: "Tu filmes là où le problème arrive : au magasin, dehors, en voyage.",
    why: "C'est concret, et on se dit « je suis passé devant hier ».",
    steps: [
      "Va à l'endroit où ton client a besoin de toi.",
      "Montre un exemple précis dès la première seconde : un prix, un produit, un lieu.",
      "Sors ton téléphone et utilise ton app en direct.",
      "Donne le résultat, puis demande quel endroit tester ensuite.",
    ],
    hooks: ["Je suis venu vérifier moi-même pour {quoi}", "Regarde ça avant d'y aller"],
    face: true,
  },
  quiz: {
    name: "Le quiz",
    what: "Une question à l'écran, on joue, puis la réponse.",
    why: "On reste pour savoir si on a bon, et on se défend en commentaire.",
    steps: [
      "Pose une question courte avec 2 à 4 réponses possibles.",
      "Laisse 3 secondes avec un compte à rebours.",
      "Donne la réponse et explique-la en une phrase.",
      "Montre que ton app propose la même chose, puis demande le score en commentaire.",
    ],
    hooks: ["9 personnes sur 10 hésitent : et toi ?", "Teste-toi sur {quoi}"],
    face: false,
  },
  jour: {
    name: "Jour 1, jour 2, jour 3…",
    what: "Tu suis un défi et tu publies chaque jour où tu en es.",
    why: "Les gens s'abonnent pour voir si tu vas y arriver.",
    steps: [
      "Choisis un défi avec une durée claire : 7, 30 ou 75 jours.",
      "Écris « Jour 1 » en gros et garde le même cadrage chaque jour.",
      "Montre ta progression dans ton app, même les mauvais jours.",
      "Finis par ce que tu feras demain.",
    ],
    hooks: ["Jour 1 : je m'occupe enfin de {quoi}", "Jour 7 : voilà où j'en suis"],
    face: true,
  },
  partie: {
    name: "La partie filmée",
    what: "Des amis jouent avec l'app et on filme leurs réactions.",
    why: "Les rires et les ratés donnent envie d'essayer avec ses propres amis.",
    steps: [
      "Réunis 2 à 4 personnes à l'aise devant la caméra.",
      "Filme toute la partie, puis garde seulement les 15 meilleures secondes.",
      "Écris la règle en une phrase au début.",
      "Finis sur la plus grosse réaction.",
    ],
    hooks: ["On a testé ce jeu à 4 et ça a dégénéré", "Fais ça à ta prochaine soirée"],
    face: true,
  },
  actu: {
    name: "L'info qui surprend",
    what: "Une info récente ou une histoire vraie, racontée en quelques secondes.",
    why: "Tout le monde en parle, donc TikTok la montre à plus de monde.",
    steps: [
      "Choisis une info vraie, liée à ton sujet, et vérifie-la.",
      "Écris le fait le plus surprenant en gros titre.",
      "Explique en 2 phrases ce que ça change pour ton client.",
      "Relie à ton app en une phrase, puis demande un avis.",
    ],
    hooks: ["Tu as vu ce qui vient de se passer ?", "Cette info change tout pour {quoi}"],
    face: false,
  },
} satisfies Record<string, VideoFormat>;

export type VideoFormatId = keyof typeof VIDEO_FORMATS;

export type VideoExample = { app: string; author: string; id: string; views: number; photo?: boolean };

export type VideoNiche = {
  slug: string;
  group: string;
  name: string;
  /** What the hooks talk about, with its article: « le budget », « les repas ». */
  quoi: string;
  /** Lowercase, no accents: words that point an idea to this niche. */
  words: string[];
  apps: string[];
  /** `analysis`: the TikTok id of the example broken down in Formats viraux. */
  formats: { id: VideoFormatId; examples: VideoExample[]; analysis?: string }[];
};
