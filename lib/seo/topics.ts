// The subjects of the generated SEO pages, one page per entry. Each family
// answers a real search: "idée de SaaS pour <métier>", "créer une
// application de <type>", "gagner de l'argent avec <compétence>", and the
// SaaS / AI vocabulary. Adding an entry adds a page: the generator picks it
// up on its next run (lib/seo/generate.ts).

import { toolNames, toolPairs } from "@/lib/seo/topics-tools";
import { jeunesTopics } from "@/lib/seo/topics-jeunes";
import { guideTopics } from "@/lib/seo/topics-guides";
import { ALTERNATIVES_2, APPLICATIONS_2, GLOSSAIRE_2, JEUNES_2, METIERS_3 } from "@/lib/seo/topics-wave2";

export type SeoFamily = "idees" | "application" | "argent" | "glossaire" | "alternatives" | "comparatifs" | "jeunes" | "guides";

/**
 * Families kept online for visitors but out of Google's index: Search Console
 * (Dec 2026) shows them at position 40-90 with no clicks, off our audience
 * (tool comparisons). On a new domain they dilute the site's quality signal.
 */
export const PRUNED_FAMILIES: SeoFamily[] = ["alternatives", "comparatifs"];
export const isPruned = (family: SeoFamily) => PRUNED_FAMILIES.includes(family);

export const FAMILIES: Record<
  SeoFamily,
  { path: string; label: string; hubTitle: string; hubDescription: string; pageTitle: (topic: string) => string }
> = {
  idees: {
    path: "/idees-saas",
    label: "Idées de SaaS par métier",
    hubTitle: "Idées de SaaS par métier : trouve un problème qui se paie",
    hubDescription:
      "Des idées de logiciels à lancer pour chaque métier : les problèmes concrets du quotidien, ce qu'un outil peut régler et comment trouver les premiers clients.",
    pageTitle: (t) => `Idées de SaaS pour les ${t}`,
  },
  application: {
    path: "/creer-application",
    label: "Créer une application",
    hubTitle: "Créer une application sans savoir coder : les guides par type d'app",
    hubDescription:
      "Comment créer une application avec l'IA, type par type : fonctionnalités indispensables, outils, prix à fixer et premiers clients.",
    pageTitle: (t) => `Créer une application de ${t} sans coder`,
  },
  argent: {
    path: "/gagner-argent",
    label: "Gagner de l'argent avec…",
    hubTitle: "Gagner de l'argent avec ce que tu sais déjà faire",
    hubDescription:
      "Comment transformer une compétence, un outil ou une passion en revenus en ligne : services, produits numériques et petits logiciels.",
    pageTitle: (t) => `Gagner de l'argent avec ${t}`,
  },
  glossaire: {
    path: "/glossaire-saas",
    label: "Glossaire SaaS et IA",
    hubTitle: "Glossaire du SaaS, de l'IA et du business en ligne",
    hubDescription:
      "Les mots du SaaS, de l'IA et du business en ligne expliqués simplement, avec des exemples concrets pour lancer ton projet.",
    pageTitle: (t) => `${t} : définition simple et exemples`,
  },
  alternatives: {
    path: "/alternatives",
    label: "Alternatives aux logiciels",
    hubTitle: "Les alternatives aux logiciels les plus utilisés",
    hubDescription:
      "Pour chaque outil connu, les alternatives sérieuses, gratuites ou payantes : à qui elles conviennent, comment choisir, et l'idée de SaaS de niche qui se cache derrière.",
    pageTitle: (t) => `Les meilleures alternatives à ${t}`,
  },
  comparatifs: {
    path: "/comparatifs",
    label: "Comparatifs d'outils",
    hubTitle: "Comparatifs d'outils : lequel choisir pour ton projet",
    hubDescription:
      "Deux outils face à face : ce que fait chacun, leurs vraies différences et lequel choisir selon ton profil et ton projet.",
    pageTitle: (t) => `${t} : lequel choisir ?`,
  },
  jeunes: {
    path: "/argent-en-ligne",
    label: "Gagner de l'argent jeune",
    hubTitle: "Gagner de l'argent en ligne quand on est jeune : les guides honnêtes",
    hubDescription:
      "Lycéen, étudiant ou jeune diplômé : comment gagner tes premiers euros en ligne, lancer ton business sans argent de départ et éviter les arnaques.",
    pageTitle: (t) => t.charAt(0).toUpperCase() + t.slice(1),
  },
  guides: {
    path: "/guides",
    label: "Guides pour lancer ton SaaS",
    hubTitle: "Lancer ton SaaS : les guides pour chaque question",
    hubDescription:
      "Trouver ton idée, construire ton SaaS avec l'IA, encaisser tes abonnements, fixer ton prix et trouver tes premiers clients : un guide pour chaque étape.",
    pageTitle: (t) => t.charAt(0).toUpperCase() + t.slice(1),
  },
};

/** URL-safe slug from a French label. */
export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

// Professions, in the plural ("pour les ___").
const METIERS = `coiffeurs|barbiers|esthéticiennes|prothésistes ongulaires|tatoueurs|maquilleurs professionnels|coachs sportifs|professeurs de yoga|professeurs de pilates|salles de sport|nutritionnistes|diététiciens|naturopathes|sophrologues|psychologues|psychothérapeutes|hypnothérapeutes|kinésithérapeutes|ostéopathes|chiropracteurs|podologues|orthophonistes|ergothérapeutes|infirmiers libéraux|sages-femmes|médecins généralistes|dentistes|orthodontistes|opticiens|pharmaciens|vétérinaires|toiletteurs pour chiens|éducateurs canins|pet-sitters|pensions pour animaux|maréchaux-ferrants|centres équestres|plombiers|électriciens|chauffagistes|climaticiens|serruriers|menuisiers|charpentiers|couvreurs|maçons|carreleurs|peintres en bâtiment|plaquistes|façadiers|paysagistes|jardiniers|élagueurs|pisciniers|architectes|architectes d'intérieur|décorateurs d'intérieur|home stagers|diagnostiqueurs immobiliers|géomètres|agents immobiliers|mandataires immobiliers|syndics de copropriété|gestionnaires locatifs|propriétaires bailleurs|loueurs saisonniers|conciergeries Airbnb|hôtels indépendants|chambres d'hôtes|campings|gîtes ruraux|restaurants|food trucks|boulangeries|pâtisseries|traiteurs|cavistes|bars|cafés|chocolatiers|fromagers|bouchers|primeurs|épiceries fines|épiceries de quartier|fleuristes|producteurs locaux|agriculteurs|maraîchers|viticulteurs|apiculteurs|éleveurs|brasseurs artisanaux|torréfacteurs|chefs à domicile|wedding planners|organisateurs d'événements|DJ|photographes|vidéastes|monteurs vidéo|graphistes|illustrateurs|web designers|développeurs freelance|community managers|rédacteurs web|traducteurs|correcteurs|consultants SEO|agences marketing|agences de communication|copywriters|podcasteurs|youtubeurs|streamers|influenceurs|créateurs de contenu|musiciens|professeurs de musique|écoles de musique|chanteurs|studios d'enregistrement|comédiens|troupes de théâtre|écoles de danse|professeurs de danse|artistes peintres|céramistes|créateurs de bijoux|couturiers|retoucheurs|cordonniers|bijoutiers|horlogers|antiquaires|brocanteurs|libraires|papetiers|imprimeurs|encadreurs|professeurs particuliers|auto-écoles|moniteurs d'auto-école|écoles de langues|professeurs de français langue étrangère|formateurs indépendants|organismes de formation|coachs de vie|coachs professionnels|coachs en séduction|coachs parentaux|conseillers en orientation|crèches|assistantes maternelles|nounous|baby-sitters|centres de loisirs|écoles privées|enseignants|directeurs d'école|associations sportives|clubs de foot|clubs de tennis|clubs de basket|arbitres|entraîneurs sportifs|préparateurs physiques|moniteurs de ski|guides de montagne|moniteurs de plongée|loueurs de vélos|loueurs de bateaux|garages automobiles|carrossiers|contrôles techniques|loueurs de voitures|vendeurs de voitures d'occasion|chauffeurs VTC|taxis|ambulanciers|déménageurs|transporteurs routiers|coursiers à vélo|livreurs indépendants|logisticiens|e-commerçants|vendeurs Vinted|vendeurs Etsy|vendeurs Amazon|dropshippers|grossistes|commerciaux indépendants|agents commerciaux|franchisés|commerçants de centre-ville|boutiques de vêtements|friperies|magasins de sport|magasins de jouets|animaleries|jardineries|quincailleries|opticiens indépendants|pressings|laveries automatiques|entreprises de nettoyage|femmes de ménage|aides à domicile|auxiliaires de vie|EHPAD|services à la personne|pompes funèbres|serruriers dépanneurs|dépanneurs informatiques|réparateurs de téléphones|réparateurs d'électroménager|installateurs de panneaux solaires|diagnostiqueurs énergétiques|artisans du bâtiment|auto-entrepreneurs|freelances|consultants indépendants|experts-comptables|comptables|avocats|notaires|huissiers|juristes|conseillers en gestion de patrimoine|courtiers en assurance|courtiers en crédit|banquiers|agents d'assurance|conseillers financiers|recruteurs|cabinets de recrutement|chargés RH|managers|chefs de projet|product managers|startups|PME|TPE|associations|mairies|collectivités locales|bibliothèques|musées|offices de tourisme|guides touristiques|agences de voyage|organisateurs de séjours|campings-cars|hôteliers|gérants de salle de réception|loueurs de matériel|loueurs de salles|coworkings|incubateurs|investisseurs immobiliers|marchands de biens|promoteurs immobiliers|étudiants|lycéens|jeunes diplômés|demandeurs d'emploi|parents|retraités|seniors|personnes en reconversion|gamers|joueurs d'échecs|collectionneurs|lecteurs|cuisiniers amateurs|jardiniers amateurs|bricoleurs|cyclistes|coureurs à pied|randonneurs|pêcheurs|chasseurs|surfeurs|skateurs|voyageurs|expatriés|nomades digitaux|propriétaires de chiens|propriétaires de chats|aquariophiles|amateurs de vin|amateurs de café|végétariens|sportifs amateurs|futurs mariés|futurs parents|colocataires|copropriétaires|locataires|bénévoles|églises et paroisses|clubs de lecture|chorales|fanfares|ludothèques|escape games|bowlings|salles d'escalade|karts|parcs de loisirs|cinémas indépendants|salles de concert|festivals|théâtres|galeries d'art|tatoueurs indépendants|instituts de beauté|spas|centres de bien-être|masseurs|réflexologues|énergéticiens|astrologues|coachs en nutrition sportive|préparateurs mentaux|cliniques vétérinaires|laboratoires d'analyses|centres de radiologie|maisons de santé|centres dentaires|pharmacies de quartier|opérateurs de drones|électriciens auto|installateurs de bornes de recharge|vendeurs de vélos électriques|réparateurs de vélos|tapissiers|ébénistes|staffeurs|vitriers|ferronniers|chaudronniers|soudeurs|imprimeurs 3D|fablabs|makers|développeurs de jeux vidéo|studios d'animation|agences web|hébergeurs web|designers UX|data analysts|formateurs en informatique|écoles de code|youtubeurs éducatifs|auteurs|éditeurs indépendants|journalistes|blogueurs|newsletters|médias locaux|radios locales`;

// Kinds of application ("créer une application de ___").
const APPLICATIONS = `prise de rendez-vous|réservation de restaurant|réservation de salle|réservation de cours|facturation|devis|gestion de stock|caisse enregistreuse|fidélité client|carte de fidélité|parrainage|gestion de projet|gestion de tâches|to-do list|prise de notes|agenda partagé|planning d'équipe|pointage des heures|gestion des congés|gestion des notes de frais|CRM|prospection commerciale|emailing|newsletter|SMS marketing|sondage|formulaire en ligne|quiz|questionnaire de satisfaction|avis clients|livre d'or|petites annonces|marketplace|location entre particuliers|covoiturage|livraison de repas|click and collect|commande en ligne|menu digital|QR code menu|e-commerce|boutique en ligne|abonnement box|dropshipping|comparateur de prix|suivi de colis|gestion de flotte|suivi de chantier|gestion locative|état des lieux|gestion de copropriété|annonces immobilières|estimation immobilière|recherche d'appartement|colocation|recrutement|offres d'emploi|CV en ligne|lettre de motivation|portfolio|site vitrine|blog|forum|réseau social|messagerie|chat en ligne|visioconférence|webinaire|formation en ligne|cours en ligne|e-learning|soutien scolaire|révision du bac|flashcards|apprentissage des langues|vocabulaire|dictée|calcul mental|quiz éducatif|suivi des devoirs|carnet de liaison|cantine scolaire|garde d'enfants|baby-sitting|suivi de grossesse|suivi de bébé|santé mentale|méditation|journal intime|suivi d'humeur|suivi du sommeil|suivi des règles|rappel de médicaments|téléconsultation|prise de rendez-vous médical|dossier patient|suivi nutritionnel|recettes de cuisine|liste de courses|planification de repas|calcul de calories|musculation|programme sportif|running|suivi de poids|yoga|coaching sportif|réservation de terrain de sport|gestion de club sportif|tournoi|paris entre amis|pronostics sportifs|fantasy football|statistiques sportives|budget personnel|gestion des dépenses|partage de dépenses|épargne|suivi d'investissements|crypto|facturation freelance|comptabilité|déclaration de chiffre d'affaires|paie|gestion de trésorerie|relance de factures|signature électronique|gestion de contrats|gestion documentaire|scan de documents|archivage|traduction|transcription audio|résumé de texte|génération de contenu|générateur de posts|planification de posts|montage vidéo|sous-titres|retouche photo|générateur d'images|générateur de logos|création de CV|création de cartes de visite|invitations de mariage|liste de mariage|organisation de mariage|organisation d'événements|billetterie|gestion de bénévoles|gestion d'association|cotisations|cagnotte|dons en ligne|pétition|vote en ligne|gestion de réunion|compte rendu de réunion|tableau de bord|reporting|analyse de données|suivi des KPI|veille concurrentielle|surveillance de prix|alertes de prix|suivi de mots-clés|audit SEO|analyse de site web|générateur de factures|générateur de devis|générateur de contrats|calculateur de prix|simulateur de prêt|simulateur de salaire|calculateur d'impôts|calculateur de TVA|convertisseur|chronomètre|minuteur pomodoro|habitudes|objectifs|motivation|bullet journal|lecture|bibliothèque personnelle|collection|inventaire|gestion de matériel|location de matériel|réservation de véhicule|parking|recharge de voiture électrique|entretien de voiture|carnet d'entretien|covoiturage domicile-travail|trajets scolaires|transport à la demande|livraison de colis|coursier|déménagement|services à domicile|ménage à domicile|jardinage|bricolage|devis artisan|mise en relation artisans|annuaire|guide local|bons plans|réductions étudiantes|tourisme|carnet de voyage|itinéraire de voyage|partage de photos|album photo|arbre généalogique|souvenirs|animaux de compagnie|suivi vétérinaire|promenade de chiens|garde d'animaux|adoption d'animaux|plantes|arrosage|potager|météo|qualité de l'air|écologie|empreinte carbone|tri des déchets|anti-gaspillage|seconde main|troc|échange de services|bénévolat|mentorat|networking|rencontres professionnelles|rencontres amicales|jeux entre amis|soirée jeux|karaoké|playlist collaborative|musique|apprentissage de la guitare|partitions|podcast|livres audio|lecture rapide|prise de parole|entraînement aux entretiens|orientation scolaire|Parcoursup|révision du permis de conduire|code de la route|annonces de stage|alternance|jobs étudiants|freelance|missions freelance|portage salarial|gestion de clients|suivi de prospects|prise de commande|gestion de restaurant|gestion d'hôtel|gestion de salon de coiffure|gestion d'institut de beauté|gestion de cabinet médical|gestion de salle de sport|gestion d'école|gestion de crèche|gestion de garage|gestion de chantier|gestion d'entrepôt|gestion de boutique|gestion de food truck|gestion de ferme|gestion de cave à vin|gestion de bibliothèque|gestion de location saisonnière|conciergerie|check-in en ligne|livret d'accueil|gestion des avis Google|réponse aux avis|chatbot|assistant IA|agent IA|support client|base de connaissances|FAQ|tickets de support|onboarding client|tutoriels|documentation`;

// Skills, tools and passions ("gagner de l'argent avec ___").
const ARGENT = `Canva|ChatGPT|Claude|l'intelligence artificielle|Midjourney|CapCut|le montage vidéo|TikTok|Instagram|YouTube|Twitch|Pinterest|LinkedIn|Snapchat|un podcast|une newsletter|un blog|le copywriting|la rédaction web|la traduction|la photographie|un drone|la vidéo|le graphisme|le design|Figma|Notion|Excel|Google Sheets|le code|Python|JavaScript|le no-code|Bubble|Webflow|WordPress|Shopify|Etsy|Vinted|Leboncoin|eBay|Amazon|le dropshipping|l'impression à la demande|les produits numériques|des ebooks|des templates Notion|des templates Canva|des presets Lightroom|des formations en ligne|du coaching|des cours particuliers|l'anglais|les langues étrangères|la musique|la guitare|le piano|le chant|la production musicale|le beatmaking|le dessin|l'illustration|la peinture|la poterie|la couture|le tricot|le crochet|la cuisine|la pâtisserie|le sport|le fitness|le yoga|la course à pied|le vélo|la randonnée|les jeux vidéo|le gaming|les échecs|le poker|les cartes Pokémon|la collection|la revente de sneakers|l'achat-revente|les brocantes|la récupération de meubles|le bricolage|l'impression 3D|la réparation de téléphones|l'informatique|le dépannage informatique|la cybersécurité|les tableurs|la comptabilité|la gestion administrative|l'assistance virtuelle|le community management|le marketing digital|la publicité Facebook|le SEO|l'affiliation|les avis en ligne|les sondages rémunérés|les applications de cashback|le parrainage|son appartement|une chambre en Airbnb|sa voiture|son parking|son jardin|son vélo|son matériel|ses vêtements|ses livres|ses photos|sa voix|son accent|son humour|son expérience|sa passion|son métier|ses études|un petit budget|zéro euro|son téléphone|un ordinateur|un SaaS|une application|un site internet|une extension Chrome|un bot Discord|un bot Telegram|Discord|Telegram|WhatsApp|Roblox|Minecraft|Fortnite|l'e-sport|les NFT|la crypto|la bourse|l'immobilier|la colocation|la sous-location|le baby-sitting|le pet-sitting|la garde de plantes|le ménage|le repassage|le jardinage|les courses à domicile|le covoiturage|la livraison à vélo|les petits boulots|les jobs étudiants|le freelancing|Malt|Fiverr|Upwork|ComeUp|les micro-tâches|la saisie de données|la transcription|la modération de contenu|les tests de sites web|les tests d'applications|l'UGC|les vidéos UGC|les avis produits|les unboxings|les ASMR|les vidéos faceless|les shorts YouTube|les comptes thématiques Instagram|les memes|les citations|les quiz|les jeux concours|les événements|l'organisation de soirées|la décoration|le home staging|le feng shui|l'astrologie|le tarot|le développement personnel|la méditation|la nutrition|le bien-être|les plantes|l'aquariophilie|les animaux|l'élevage|l'apiculture|le potager|les produits locaux|la vente sur les marchés|les bougies artisanales|les savons artisanaux|les cosmétiques maison|les bijoux faits main|le upcycling|la customisation de vêtements|la sérigraphie|la broderie|les stickers|les affiches|les cartes de vœux|les faire-part|les puzzles personnalisés|les mugs personnalisés|les t-shirts personnalisés`;

// SaaS, AI and online business vocabulary.
const GLOSSAIRE = `SaaS|MRR|ARR|churn|LTV|CAC|ARPU|MVP|product-market fit|freemium|essai gratuit|abonnement|pricing|landing page|tunnel de vente|taux de conversion|onboarding|rétention|cohorte|upsell|cross-sell|downsell|paywall|checkout|Stripe|webhook|API|API REST|endpoint|backend|frontend|full-stack|base de données|SQL|NoSQL|Supabase|Firebase|PostgreSQL|authentification|OAuth|SSO|JWT|hébergement|serveur|cloud|serverless|Vercel|Netlify|nom de domaine|DNS|SSL|HTTPS|CDN|cache|GitHub|Git|dépôt|commit|pull request|déploiement|CI/CD|environnement de production|variables d'environnement|clé API|framework|Next.js|React|Tailwind|TypeScript|JavaScript|Python|no-code|low-code|vibe coding|prompt|prompt engineering|LLM|IA générative|agent IA|token|fenêtre de contexte|hallucination|RAG|fine-tuning|embedding|chatbot|Claude Code|Cursor|Lovable|Bolt|Replit|ChatGPT|Copilot|automatisation|Zapier|Make|n8n|intégration|webhook Stripe|facturation récurrente|TVA|micro-entreprise|SIRET|URSSAF|CGV|mentions légales|RGPD|cookies|politique de confidentialité|B2B|B2C|B2B2C|niche|persona|cible|proposition de valeur|USP|concurrence|benchmark|positionnement|branding|copywriting|SEO|SEA|SEM|mot-clé|backlink|sitemap|indexation|Search Console|Google Analytics|KPI|dashboard|A/B test|growth hacking|marketing de contenu|UGC|influence|affiliation|programme de parrainage|cold email|prospection|lead|lead magnet|newsletter|emailing|séquence email|taux d'ouverture|CTA|bounce rate|trafic organique|trafic payant|CPC|CPM|ROI|ROAS|bootstrapping|levée de fonds|business angel|seed|startup|scale-up|side project|micro-SaaS|indie hacker|build in public|solopreneur|revenu passif|revenu récurrent|marge brute|seuil de rentabilité|point mort|trésorerie|cash-flow|valorisation|exit|roadmap|backlog|sprint|user story|feedback|NPS|support client|base de connaissances|SLA|uptime|scalabilité|multi-tenant|white label|marketplace|plateforme|application web|application mobile|PWA|responsive|UX|UI|wireframe|maquette|prototype|design system|accessibilité|open source|licence|propriété intellectuelle|marque déposée`;

// More professions, added after the first batch (generated after it).
const METIERS_2 = `boulangers-pâtissiers|charcutiers-traiteurs|poissonniers|glaciers|crêperies|pizzerias|restaurants japonais|restaurants végétariens|kebabs|fast-foods indépendants|dark kitchens|bars à cocktails|bars à vin|salons de thé|coffee shops|brasseries|guinguettes|discothèques|organisateurs de mariages|loueurs de robes de mariée|fleuristes événementiels|photographes de mariage|vidéastes de mariage|magiciens|animateurs pour enfants|clowns|sonorisateurs|éclairagistes|régisseurs|techniciens du spectacle|ingénieurs du son|beatmakers|producteurs de musique|labels indépendants|managers d'artistes|tourneurs|bookers|attachés de presse|agences de relations presse|agences d'influence|agences événementielles|agences de mannequins|mannequins|modèles photo|stylistes|personal shoppers|conseillers en image|coloristes|perruquiers|barbiers à domicile|coiffeurs à domicile|esthéticiennes à domicile|onglerie|extensions de cils|maquilleuses mariage|salons de massage|centres d'amincissement|cryothérapie|instituts de bronzage|salles de boxe|clubs de MMA|dojos de judo|clubs de karaté|clubs de natation|maîtres-nageurs|clubs de rugby|clubs de handball|clubs de volley|clubs de golf|clubs d'équitation|clubs de voile|clubs de cyclisme|clubs de course à pied|clubs de randonnée|clubs d'échecs|clubs de padel|centres de padel|salles de crossfit|studios de pilates|studios de yoga|coachs à domicile|coachs en ligne|coachs running|coachs de boxe|entraîneurs de foot|recruteurs sportifs|agents de joueurs|kinés du sport|podologues du sport|ostéopathes animaliers|comportementalistes canins|éleveurs de chiens|éleveurs de chats|refuges pour animaux|associations de protection animale|taxidermistes|toiletteurs à domicile|vétérinaires équins|pharmacies vétérinaires|médecins spécialistes|cardiologues|dermatologues|pédiatres|gynécologues|psychiatres|neuropsychologues|psychomotriciens|orthoptistes|audioprothésistes|prothésistes dentaires|ambulances privées|centres de rééducation|cliniques esthétiques|chirurgiens esthétiques|centres de santé|infirmiers en santé au travail|médecins du travail|préparateurs en pharmacie|coachs en sommeil|doulas|conseillères en lactation|accompagnants de fin de vie|aidants familiaux|maisons de retraite|résidences seniors|téléassistance|portage de repas|transport de personnes âgées|aides ménagères|jardiniers à domicile|bricoleurs à domicile|multiservices|homme toutes mains|installateurs de cuisines|cuisinistes|salles de bains|installateurs de fenêtres|stores et volets|portails et clôtures|domoticiens|installateurs d'alarmes|vidéosurveillance|agents de sécurité|sociétés de sécurité|détectives privés|serruriers d'urgence|ramoneurs|désinsectiseurs|dératiseurs|nettoyage de vitres|nettoyage de toitures|nettoyage après sinistre|débarras de maisons|vide-greniers|recycleries|ressourceries|ferrailleurs|casses automobiles|dépanneurs auto|remorqueurs|garages motos|concessionnaires|loueurs d'utilitaires|loueurs de camping-cars|moniteurs moto|écoles de pilotage|aéroclubs|pilotes de drone|bateaux-écoles|ports de plaisance|chantiers navals|loueurs de jet-ski|moniteurs de surf|écoles de kitesurf|moniteurs d'escalade|accompagnateurs en montagne|refuges de montagne|stations de ski|loueurs de skis|centres de vacances|colonies de vacances|campings à la ferme|fermes pédagogiques|vente à la ferme|AMAP|coopératives agricoles|horticulteurs|pépiniéristes|arboriculteurs|céréaliers|éleveurs de volailles|fromagers fermiers|vignerons indépendants|distilleries artisanales|cidreries|microbrasseries|caves à bières|épiceries vrac|épiceries bio|magasins de producteurs|boucheries halal|boulangeries bio|traiteurs asiatiques|traiteurs libanais|livreurs de courses|supérettes|stations-service|bureaux de tabac|marchands de journaux|bouquinistes|disquaires|magasins de jeux de société|boutiques de mangas|boutiques de cartes à collectionner|magasins de modélisme|magasins de musique|luthiers|accordeurs de piano|loueurs d'instruments|écoles de théâtre|écoles de cinéma|écoles de photographie|écoles de design|écoles de commerce|universités|BTS|CFA|centres de formation d'apprentis|écoles d'infirmiers|instituts de formation|organismes Qualiopi|formateurs en sécurité|formateurs SST|formateurs en management|consultants RH|coachs en entreprise|médiateurs|conciliateurs|commissaires aux comptes|administrateurs judiciaires|mandataires judiciaires|avocats en droit du travail|avocats en droit de la famille|avocats d'affaires|conseils en propriété industrielle|agents immobiliers de luxe|chasseurs immobiliers|courtiers immobiliers|diagnostiqueurs amiante|experts en bâtiment|économistes de la construction|bureaux d'études|ingénieurs structure|topographes|urbanistes|paysagistes concepteurs|architectes paysagistes|entreprises de terrassement|entreprises de démolition|entreprises de BTP|conducteurs de travaux|chefs de chantier|grutiers|loueurs d'engins|entreprises de rénovation énergétique|isolation des combles|pompes à chaleur|poêles à bois|installateurs de climatisation|frigoristes|ascensoristes|entreprises de maintenance|facility managers|gestionnaires de patrimoine immobilier|asset managers|family offices|fintechs|néobanques|assurtechs|proptechs|edtechs|healthtechs|legaltechs|agritechs|startups de la mobilité|ESN|intégrateurs Salesforce|agences Shopify|agences WordPress|agences Webflow|agences no-code|agences IA|consultants IA|formateurs IA|prompt engineers|développeurs mobile|développeurs back-end|développeurs front-end|DevOps|administrateurs système|ingénieurs cybersécurité|pentesters|DPO|consultants RGPD|testeurs QA|scrum masters|coachs agiles|designers produit|motion designers|modélistes 3D|game designers|testeurs de jeux vidéo|e-sportifs|équipes e-sport|organisateurs de tournois|cosplayers|créateurs de figurines|imprimeurs textiles|brodeurs|marquage publicitaire|enseignistes|sérigraphes|agences de packaging|emballeurs|logisticiens e-commerce|préparateurs de commandes|entrepôts partagés|transitaires|douaniers|importateurs|exportateurs|grossistes alimentaires|centrales d'achat|distributeurs|représentants de commerce|VRP|négociants|marchands de vin|courtiers en vin|sommeliers|œnologues|barmans|baristas|serveurs|cuisiniers|chefs de cuisine|plongeurs|maîtres d'hôtel|réceptionnistes|gouvernantes d'hôtel|concierges d'hôtel|voituriers|agents d'accueil|standardistes|secrétaires indépendantes|assistantes virtuelles|office managers|téléconseillers|centres d'appels|télévendeurs`;

function list(raw: string) {
  return [...new Set(raw.split("|").map((s) => s.trim()).filter(Boolean))];
}

export type SeoTopic = { family: SeoFamily; slug: string; topic: string };

/** Every page there should be, in the order they are generated. */
export function allTopics(): SeoTopic[] {
  const out: SeoTopic[] = [];
  // One page per family and slug, across every list (waves included).
  const seen = new Set<string>();
  const add = (family: SeoFamily, raw: string, slugOf: (t: string) => string) => {
    for (const topic of list(raw)) {
      const slug = slugOf(topic);
      if (!slug || seen.has(`${family}/${slug}`)) continue;
      seen.add(`${family}/${slug}`);
      out.push({ family, slug, topic });
    }
  };
  add("idees", METIERS, (t) => slugify(t));
  add("application", APPLICATIONS, (t) => slugify(t));
  add("argent", ARGENT, (t) => slugify(t.replace(/^(l'|la |le |les |des |du |un |une |son |sa |ses )/i, "")));
  add("glossaire", GLOSSAIRE, (t) => slugify(t));
  add("jeunes", jeunesTopics().join("|"), (t) => slugify(t));
  add("idees", METIERS_2, (t) => slugify(t));
  add("alternatives", toolNames().join("|"), (t) => slugify(t));
  add("comparatifs", toolPairs().join("|"), (t) => slugify(t));
  // Second wave (lib/seo/topics-wave2.ts).
  add("jeunes", JEUNES_2.join("|"), (t) => slugify(t));
  add("application", APPLICATIONS_2, (t) => slugify(t));
  add("glossaire", GLOSSAIRE_2, (t) => slugify(t));
  add("alternatives", ALTERNATIVES_2.join("|"), (t) => slugify(t));
  add("idees", METIERS_3, (t) => slugify(t));
  // Clickable guides, one question each (lib/seo/topics-guides.ts).
  add("guides", guideTopics().join("|"), (t) => slugify(t));
  return out;
}
