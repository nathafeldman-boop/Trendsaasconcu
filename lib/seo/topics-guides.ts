// The "guides" family: clickable, question-shaped articles about every step
// of launching a SaaS (idea, building, payments, pricing, first clients,
// growth). Each one answers its question for real, then shows how
// SaaSFounder does that step for the reader. One subject per line.

const RAW = `
les 10 meilleures idées de SaaS à lancer cette année
les 15 idées de micro-SaaS rentables à lancer seul
les 20 idées de SaaS B2B qui se vendent aux petites entreprises
les idées de SaaS qu'on peut lancer en un week-end
les idées de SaaS pour débutant sans compétence technique
les idées de SaaS avec l'IA qui se vendent vraiment
comment trouver une idée de SaaS rentable
comment savoir si une idée de SaaS va marcher
comment valider une idée de SaaS avant de coder
comment trouver un problème que les gens sont prêts à payer
comment trouver une niche pour son SaaS
comment copier une idée de SaaS qui marche déjà sans plagier
comment lancer un SaaS de A à Z
comment lancer un SaaS sans savoir coder
comment lancer un SaaS seul
comment lancer un SaaS avec moins de 100 euros
comment lancer un SaaS en 7 jours
comment lancer un SaaS à côté de son travail
comment lancer un SaaS quand on est étudiant
comment créer un SaaS avec l'IA étape par étape
comment créer un SaaS avec ChatGPT
comment créer un SaaS avec Claude
comment créer un SaaS avec Lovable
comment créer un SaaS avec Cursor
comment créer un SaaS avec Replit
comment créer un SaaS avec Bolt
où créer son SaaS : les meilleurs outils pour le construire
quel outil choisir pour créer son premier SaaS
quel hébergement choisir pour son SaaS
où héberger son SaaS gratuitement
quelle base de données choisir pour son SaaS
comment mettre son SaaS en ligne
comment acheter un nom de domaine pour son SaaS
quelle application de paiement utiliser pour son SaaS
Stripe ou PayPal : quel paiement choisir pour son SaaS
comment encaisser des abonnements sur son SaaS
comment mettre en place Stripe sur son SaaS
comment recevoir l'argent de son SaaS sur son compte bancaire
comment proposer un essai gratuit sur son SaaS
comment gérer les paiements échoués de son SaaS
comment monétiser son SaaS
comment fixer le prix de son SaaS
abonnement mensuel ou annuel : que choisir pour son SaaS
freemium ou payant : quel modèle pour son SaaS
combien facturer son SaaS par mois
comment augmenter le prix de son SaaS sans perdre de clients
combien rapporte un SaaS
combien de temps pour qu'un SaaS soit rentable
combien coûte la création d'un SaaS
combien de clients pour vivre de son SaaS
peut-on devenir riche avec un SaaS
comment trouver ses premiers clients SaaS
comment trouver ses 10 premiers clients SaaS sans budget
comment vendre son SaaS sur TikTok
comment vendre son SaaS sur Instagram
comment vendre son SaaS sur LinkedIn
comment faire connaître son SaaS gratuitement
comment faire du SEO pour son SaaS
comment écrire la page d'accueil de son SaaS
comment faire une démo de son SaaS qui convainc
comment démarcher des clients pour son SaaS
comment utiliser l'affiliation pour vendre son SaaS
comment faire des vidéos qui vendent son SaaS
comment trouver des créateurs de contenu pour son SaaS
comment garder ses clients SaaS plus longtemps
comment réduire le churn de son SaaS
comment récupérer les avis clients de son SaaS
comment passer de 0 à 1 000 euros par mois avec un SaaS
comment passer de 1 000 à 10 000 euros par mois avec un SaaS
comment faire grandir son SaaS sans embaucher
comment automatiser son SaaS pour qu'il tourne seul
comment revendre son SaaS
quel statut juridique pour vendre un SaaS
comment déclarer les revenus de son SaaS
quelles mentions légales pour un SaaS
comment rendre son SaaS conforme au RGPD
comment écrire les CGV de son SaaS
les erreurs à éviter quand on lance son premier SaaS
pourquoi la plupart des SaaS échouent
les étapes pour passer de l'idée au premier client SaaS
la checklist complète avant de lancer son SaaS
le planning de 30 jours pour lancer son SaaS
ce qu'il faut savoir avant de lancer un SaaS
SaaS ou dropshipping : lequel lancer
SaaS ou formation en ligne : lequel rapporte le plus
SaaS ou application mobile : que créer en premier
SaaS ou freelance : comment choisir
pourquoi lancer un SaaS plutôt qu'un autre business
les exemples de petits SaaS rentables lancés par une seule personne
comment écrire le prompt parfait pour créer son SaaS avec l'IA
comment corriger les bugs de son SaaS avec l'IA
comment ajouter la connexion et les comptes clients à son SaaS
comment ajouter un tableau de bord à son SaaS
comment envoyer des emails automatiques depuis son SaaS
comment suivre le chiffre d'affaires de son SaaS
comment calculer le MRR de son SaaS
comment lancer un SaaS à 16 ans
comment lancer un SaaS à 18 ans
comment lancer un SaaS sans argent
comment lancer un SaaS en partant de son métier
comment transformer une compétence en SaaS
comment transformer un fichier Excel en SaaS
comment créer un SaaS pour les commerçants
comment créer un SaaS pour les coachs
comment créer un SaaS pour les artisans
comment créer un SaaS pour les restaurants
comment créer un SaaS pour les agences
comment créer un SaaS pour les créateurs de contenu
comment créer un SaaS pour les étudiants
comment créer un SaaS de prise de rendez-vous
comment créer un SaaS de facturation
comment créer un SaaS de génération de contenu avec l'IA
comment créer un SaaS de CRM simple
comment créer un SaaS de réservation
comment rester motivé pendant le lancement de son SaaS
combien d'heures par semaine pour lancer un SaaS
quel est le meilleur site pour créer un SaaS sans savoir coder
quel outil utiliser pour trouver une idée de SaaS
quelle IA utiliser pour créer un SaaS de A à Z
comment créer un SaaS avec ChatGPT sans savoir coder
comment créer un SaaS avec Claude Code étape par étape
comment créer un SaaS avec Lovable étape par étape
comment lancer un SaaS avec moins de 50 euros
comment lancer un SaaS en partant de zéro sans argent
comment créer un revenu qui ne dépend pas d'un patron
comment quitter son job grâce à un SaaS sans prendre de risque
quel business en ligne lancer quand on ne sait rien faire
quel business lancer en 2027 avec l'IA
est-ce qu'on peut vraiment gagner de l'argent avec un SaaS
combien de temps pour avoir ses premiers clients sur un SaaS
combien coûte la création d'un SaaS avec l'IA
SaaS ou dropshipping : lequel choisir pour débuter
SaaS ou freelance : lequel choisir pour gagner de l'argent
SaaS ou formation en ligne : lequel rapporte le plus
les meilleurs outils no-code et IA pour créer un SaaS
les meilleures plateformes pour apprendre à lancer un SaaS
SaaSFounder : comment ça marche et pour qui c'est fait
comment trouver ses 10 premiers clients pour un SaaS
comment vendre un SaaS sur TikTok
comment fixer le prix d'abonnement de son premier SaaS
`;

export function guideTopics() {
  return RAW.split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}
