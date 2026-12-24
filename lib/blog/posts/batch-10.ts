import type { BlogPost } from "@/lib/blog/types";

export const POSTS_10: BlogPost[] = [
  {
    slug: "devenir-founder",
    title: "Devenir founder : définition et étapes pour partir de zéro",
    description:
      "Founder, ça veut dire quoi ? Ce que fait un founder de SaaS, comment commencer sans diplôme ni équipe, et les obstacles à connaître avant.",
    category: "lancer",
    date: "2026-12-24",
    body: `Un **founder**, c'est un fondateur : la personne qui crée une entreprise. Il n'y a ni diplôme ni examen pour le devenir. Tu deviens founder quand tu proposes un produit à de vrais clients. Pas quand tu l'écris dans ta bio.

Voici ce que fait un founder, comment commencer quand on part de zéro, et ce qui est difficile.

## Founder : ce que le mot veut dire

« Founder » est le mot anglais pour « fondateur ». On l'entend surtout dans le monde des startups et des logiciels. Tu croiseras aussi ces mots :

- **Cofounder** (cofondateur) : une personne qui crée l'entreprise avec toi.
- **Solo founder** : quelqu'un qui crée son entreprise seul.
- **SaaS founder** : le fondateur d'un [SaaS](/blog/c-est-quoi-un-saas), un logiciel en ligne que les clients paient par abonnement.
- **CEO** : la personne qui dirige l'entreprise. C'est un rôle. Un founder peut être CEO, mais un CEO n'a pas forcément créé l'entreprise.

Founder n'est pas un statut juridique. Pour vendre en France, il te faut un vrai statut. Pour un premier projet seul, c'est souvent la [micro-entreprise](/blog/statut-micro-entreprise-saas).

## Ce que fait un founder de SaaS

On imagine quelqu'un qui code toute la journée. En réalité, un founder qui démarre seul a quatre métiers :

1. **Comprendre un problème.** Il parle à des gens et cherche ce qui leur fait perdre du temps ou de l'argent.
2. **Construire une solution.** Il code, ou il guide une IA qui code pour lui.
3. **Vendre.** Il contacte des clients, montre son outil, demande un paiement.
4. **Aider ses clients.** Il répond aux questions, corrige les bugs, améliore l'outil.

Prenons un exemple inventé. Léa veut aider les professeurs de musique à ne plus oublier les paiements de leurs élèves. Le lundi, elle appelle deux professeurs. Le mardi, elle ajoute un rappel automatique. Le mercredi, elle montre l'outil à un troisième professeur. Le jeudi, elle corrige ce qu'il n'a pas compris. Le code n'est qu'une partie de sa semaine.

## Ce qu'il te faut, et ce qu'il ne te faut pas

**Ce qui n'est pas obligatoire pour commencer :**

- savoir coder : tu peux [créer un SaaS sans coder](/blog/creer-un-saas-sans-coder) avec l'aide de l'IA ;
- une idée jamais vue : si des concurrents ont des clients, c'est que le problème existe ;
- des investisseurs : un petit logiciel peut démarrer avec un petit budget ;
- un associé : c'est un choix, pas une condition.

**Ce dont tu as vraiment besoin :**

- quelques heures fixes chaque semaine ;
- l'accès à des gens qui ont le problème que tu veux régler ;
- le courage de proposer, d'entendre « non » et de continuer ;
- un peu d'argent pour les outils, le nom de domaine et les imprévus. Voir [combien coûte la création d'un SaaS](/guides/combien-coute-la-creation-d-un-saas).

## Comment devenir founder en partant de zéro

### 1. Choisis des gens avant de choisir une idée

Prends un groupe que tu peux joindre cette semaine : ton ancien métier, ton club, les commerces de ta rue. Il sera bien plus facile de leur poser des questions, puis de leur vendre quelque chose.

### 2. Trouve un problème qui revient souvent

Demande-leur de te raconter la dernière fois qu'ils ont perdu du temps sur une tâche. Note leurs mots. Un problème qui revient chaque semaine a plus de chances de justifier un abonnement qu'un problème qui arrive une fois par an. Si tu bloques, lis [comment trouver une idée de SaaS](/blog/trouver-une-idee-de-saas).

### 3. Vérifie qu'ils sont prêts à s'engager

« Bonne idée ! » ne prouve rien. Bpifrance Création conseille de chercher des [signes d'engagement](https://bpifrance-creation.fr/encyclopedie/letude-marche/valider-son-marche/valider-son-marche-lancer-son-activite) : une demande de démonstration, un rendez-vous, une précommande ou un premier achat. Tu peux suivre notre [méthode de validation en 7 jours](/blog/valider-une-idee-de-saas).

### 4. Construis une toute petite version

Garde une seule fonction : celle qui règle le problème. Pour Léa, c'est « voir qui n'a pas payé et envoyer un rappel ». Pas de messagerie, pas d'application mobile, pas de statistiques. C'est ce qu'on appelle un [MVP](/blog/creer-un-mvp-saas).

Avant d'accueillir du monde, crée deux comptes de test. Vérifie que le premier ne peut pas voir les données du second.

### 5. Vends à la main

Au début, personne ne te connaît. Paul Graham, cofondateur de l'accélérateur Y Combinator, le dit clairement : il ne faut pas attendre les utilisateurs, [il faut aller les chercher](https://paulgraham.com/ds.html). Écris à une personne à la fois :

> « Bonjour, j'ai créé un petit outil qui rappelle les paiements en retard aux élèves. Je cherche trois professeurs pour l'essayer et me dire ce qui ne va pas. Je peux vous le montrer en 10 minutes ? »

La suite est dans [trouver ses premiers clients SaaS](/blog/trouver-ses-premiers-clients-saas).

### 6. Mets-toi en règle avant d'encaisser

Choisis ton statut, prépare tes conditions de vente et protège les données de tes clients. Consulte la liste des [obligations légales d'un SaaS](/blog/obligations-legales-saas). Si tu es mineur et non émancipé, la micro-entreprise ne t'est pas ouverte. À partir de 16 ans, tu peux créer seulement une société à associé unique, avec l'accord de tes parents. Lis d'abord [les règles officielles](https://entreprendre.service-public.gouv.fr/vosdroits/F31627).

### 7. Décide avec ce que tu as appris

Fixe une date, par exemple dans un mois. Ce jour-là, regarde les faits : qui utilise l'outil, qui paie, qui est parti et pourquoi. Puis choisis : continuer, changer de cible, ou arrêter. Arrêter une idée qui ne marche pas n'est pas un échec personnel.

## Les obstacles dont on parle peu

- **Tu peux ne rien gagner.** Des mois de travail ne garantissent aucun client. Garde ton revenu actuel tant que ton projet ne te fait pas vivre.
- **Beaucoup de projets s'arrêtent.** Selon [l'Insee](https://www.insee.fr/fr/statistiques/8634000), 28 % des micro-entrepreneurs immatriculés en 2018 étaient encore actifs cinq ans après. Parmi ceux qui avaient vraiment démarré leur activité, c'était 39 %. Ces chiffres couvrent tous les métiers, pas seulement les SaaS.
- **Vendre fait peur.** Construire est plus confortable que d'écrire à des inconnus. C'est pour ça que beaucoup de débutants ajoutent des fonctions au lieu de chercher des clients.
- **L'IA ne fait pas tout.** Elle écrit du code, mais elle se trompe. Tu restes responsable de la sécurité, des paiements et des données de tes clients.
- **On se sent vite seul.** Trouve une personne à qui raconter ton avancée chaque semaine.

## Seul ou avec un cofounder ?

**Commence seul** si ton projet est petit et si tu peux tester l'idée toi-même. Tu décides vite, mais tu portes tout.

**Cherche un associé** s'il apporte quelque chose qui te manque vraiment, comme la vente ou la technique. Travaillez d'abord ensemble sur un petit projet de deux semaines. Ensuite, mettez par écrit qui fait quoi, qui possède quelle part et ce qui se passe si l'un de vous part.

Ne prends pas un associé juste parce que tu as peur de commencer.

## Ton plan pour les 7 prochains jours

1. **Jour 1** : choisis un groupe de personnes que tu connais.
2. **Jour 2** : écris cinq questions sur leurs tâches pénibles.
3. **Jours 3 et 4** : parle à trois personnes. Écoute plus que tu ne parles.
4. **Jour 5** : choisis le problème qui revient le plus.
5. **Jour 6** : décris ta solution en une phrase et dessine un seul écran sur papier.
6. **Jour 7** : montre-le aux mêmes personnes et demande si elles veulent l'essayer.

À la fin de la semaine, tu n'auras pas encore d'entreprise. Mais tu auras fait le vrai travail d'un founder : parler à des clients et leur proposer quelque chose.`,
    faq: [
      {
        q: "Quelle est la différence entre un founder et un entrepreneur ?",
        a: "Les deux mots se recoupent. Un founder est la personne qui a créé l'entreprise. Un entrepreneur peut aussi avoir repris une entreprise existante. En France, « founder » s'emploie surtout pour les startups et les logiciels.",
      },
      {
        q: "Faut-il un diplôme pour devenir founder ?",
        a: "Non, aucun diplôme n'est exigé pour créer un logiciel et le vendre. Certains métiers réglementés, comme ceux de la santé ou du droit, ont leurs propres règles : vérifie-les si ton outil touche à ces domaines.",
      },
      {
        q: "Peut-on devenir founder en gardant son travail ?",
        a: "Oui, beaucoup de projets peuvent commencer le soir ou le week-end. Relis d'abord ton contrat de travail : il peut contenir une clause d'exclusivité ou de non-concurrence.",
      },
      {
        q: "Combien gagne un founder de SaaS ?",
        a: "Il n'y a pas de salaire fixe. Au début, un founder peut ne rien gagner. Son revenu dépend du nombre de clients, du prix, des frais, des cotisations et des impôts.",
      },
    ],
  },
  {
    slug: "formation-creer-un-saas-avec-l-ia",
    title: "Formation pour créer un SaaS avec l'IA : comment choisir",
    description:
      "Ce qu'une formation SaaS et IA doit t'apprendre, les moyens d'apprendre gratuitement, les signes d'alerte et les cas où tu n'en as pas besoin.",
    category: "creer",
    date: "2026-12-24",
    body: `Tu n'es pas obligé de payer une formation pour créer un SaaS avec l'IA. Les bases s'apprennent gratuitement. Une bonne formation peut quand même t'aider si tu as besoin d'un ordre clair, de retours sur ton travail ou d'une personne qui répond quand tu bloques.

> **À savoir avant de lire :** cet article est publié par SaaSFounder, et nous vendons un produit pour créer un SaaS avec l'IA. Nous ne sommes donc pas neutres. C'est pour ça qu'il n'y a ici aucun classement de formations. Tu trouveras des critères à appliquer à toutes les offres, y compris la nôtre.

## As-tu vraiment besoin d'une formation ?

**Tu peux t'en passer si :**

- tu sais chercher une réponse et suivre un tutoriel jusqu'au bout ;
- tu n'as pas encore essayé de construire quelque chose ;
- tu n'as pas encore d'idée ni parlé à un seul client ;
- tu devrais emprunter ou toucher à ton argent de secours pour la payer.

**Elle peut être utile si :**

- tu as essayé seul et tu sais précisément où tu bloques ;
- tu veux qu'une personne regarde ton projet et te corrige ;
- tu as besoin de rendez-vous fixes pour avancer.

Le test le plus simple : passe d'abord une semaine à apprendre gratuitement. Le plan est plus bas. Si tu payes ensuite, tu sauras pourquoi.

## Ce qu'une bonne formation doit t'apprendre

Un SaaS est un logiciel en ligne vendu par abonnement. Générer une jolie page avec une IA ne suffit pas. Vérifie que le programme couvre ces huit sujets :

1. **Trouver et tester une idée** : parler à des clients avant de construire.
2. **Réduire le projet** : choisir une seule fonction pour la première version.
3. **Guider l'IA** : écrire une demande claire, avancer par petites étapes, corriger une erreur. Voir [écrire un prompt pour créer une application](/blog/ecrire-un-prompt-pour-creer-une-application).
4. **Gérer les comptes et les données** : inscription, connexion, base de données.
5. **Sécuriser** : empêcher un client de voir les données d'un autre, et garder les clés secrètes hors du code public.
6. **Encaisser** : abonnement, paiement refusé, résiliation, remboursement.
7. **Mettre en ligne et réparer** : nom de domaine, sauvegardes, erreurs après le lancement.
8. **Vendre et respecter la loi** : premiers clients, conditions de vente, données personnelles.

Beaucoup de programmes insistent sur la construction. Regarde de près les points 1, 5 et 8 : sans eux, tu peux finir avec un outil que personne n'achète ou qui laisse fuiter des données.

## Apprendre gratuitement : par où commencer

Ces ressources existent déjà. Certaines sont en anglais, mais tu peux activer les sous-titres quand il y en a ou demander à une IA de t'expliquer un passage.

- **Pour l'idée et le projet** : les [Tutos Créa de Bpifrance Création](https://bpifrance-creation.fr/tutos-crea), 42 vidéos en français, de l'idée au lancement.
- **Pour lancer une startup** : [Startup School](https://www.startupschool.org/), le cours en ligne gratuit de Y Combinator, en anglais.
- **Pour comprendre l'IA** : la [Claude Academy](https://academy.claude.com/fr), les cours gratuits d'Anthropic. Le site existe en français.
- **Pour coder avec Claude Code** : la [documentation officielle en français](https://code.claude.com/docs/fr/overview). La lire est gratuit, mais utiliser l'outil demande en général un abonnement payant ou un compte facturé.
- **Pour voir un projet complet** : cette [vidéo en français sur le site de Lovable](https://lovable.dev/fr/video/comment-crer-un-saas-de-a-z-sans-coder-guide-complet-avec-lovable). Elle va de l'idée à la mise en ligne. Elle vient de Digitiz et montre l'outil Lovable : prends-la comme une démonstration, pas comme un avis neutre.
- **Pour les comptes et les données** : le [guide de démarrage de Supabase](https://supabase.com/docs/guides/getting-started), en anglais, ou notre article [Supabase pour débutant](/blog/supabase-debutant).
- **Pour les paiements** : la [page de test de Stripe](https://docs.stripe.com/testing). Elle montre comment simuler un paiement sans déplacer d'argent.

Le gratuit a un défaut : c'est à toi de tout remettre dans l'ordre. Et personne ne vérifie ton travail.

## Ton test gratuit de 7 jours

1. **Jour 1** : choisis un problème simple que tu connais, et parle à une personne qui l'a.
2. **Jour 2** : écris ce que l'outil doit faire en cinq lignes.
3. **Jour 3** : demande à une IA de créer un seul écran. Notre [comparatif de Lovable, Bolt et Replit](/blog/lovable-bolt-replit-comparatif) peut t'aider à choisir l'outil.
4. **Jour 4** : fais enregistrer une information, puis vérifie qu'elle est toujours là quand tu recharges la page.
5. **Jour 5** : ajoute la connexion, crée deux comptes et vérifie que chacun ne voit que ses données.
6. **Jour 6** : montre ton écran à la personne du jour 1.
7. **Jour 7** : note ce que tu as réussi et ce qui t'a bloqué.

N'utilise que de fausses données pendant ce test.

Ta liste du jour 7 est ton meilleur guide d'achat. Si tu as bloqué sur la connexion, cherche une aide sur la connexion. Tu n'as pas forcément besoin d'un programme complet.

## Les signes d'une mauvaise formation

- **Un revenu promis.** « 5 000 € par mois en 30 jours » : personne ne peut te le garantir.
- **Des preuves impossibles à vérifier.** Une capture de paiements ne montre ni les frais, ni les remboursements, ni d'où vient l'argent. Demande le lien d'un SaaS en ligne créé par un élève.
- **Un programme flou.** « Mindset », « secrets », « méthode exclusive », mais aucune liste de leçons.
- **Le prix caché jusqu'à un appel.** Tu dois pouvoir réfléchir sans vendeur au téléphone.
- **La pression.** « Dernière place », « décide ce soir », « paie en plusieurs fois, tu te rembourseras vite ».
- **Aucune date de mise à jour.** Les outils d'IA changent vite. Une vidéo ancienne peut montrer des boutons qui n'existent plus.
- **Un vendeur introuvable.** Pas de nom d'entreprise, pas de conditions de vente, pas de contact.

Un seul de ces signes ne prouve pas une arnaque. Mais il doit te faire ralentir et poser des questions. Nous parlons aussi de ce sujet dans [faut-il acheter une formation pour gagner de l'argent](/argent-en-ligne/faut-il-acheter-une-formation-pour-gagner-de-l-argent).

## Les questions à poser avant de payer

Copie ce message et envoie-le au vendeur :

> « Bonjour, avant d'acheter, pouvez-vous me dire : 1) la date de la dernière mise à jour, 2) le projet que j'aurai construit à la fin, 3) qui répond à mes questions et sous quel délai, 4) le coût des outils à payer en plus, 5) vos conditions exactes de remboursement ? »

Garde la réponse écrite. Si elle est vague, n'achète pas.

### Vérifie le remboursement et les 14 jours

Pour un achat à distance, tu as en principe [14 jours pour changer d'avis](https://www.service-public.gouv.fr/particuliers/vosdroits/F10485). Mais il y a une exception importante. Pour un contenu numérique en ligne, tu peux perdre ce droit si l'accès commence avec ton accord et si tu y renonces.

Lis donc la case que tu coches avant de payer. Une garantie commerciale « satisfait ou remboursé » est autre chose : elle a ses propres conditions, fixées par le vendeur.

### Vérifie le CPF sur le site officiel

Pour utiliser ton CPF, une formation à la création d'entreprise [doit mener à une certification](https://www.service-public.gouv.fr/particuliers/vosdroits/F10705). Une participation de 150 € reste aussi à ta charge dans le cas général, avec des exceptions. Une hausse est prévue dans le projet de loi de finances pour 2027 : vérifie le montant avant de t'inscrire.

Cherche toi-même la formation sur Mon Compte Formation. Ne donne jamais ton mot de passe à un vendeur. Et souviens-toi qu'une formation finançable n'est pas forcément la bonne pour toi.

## Et SaaSFounder dans tout ça ?

SaaSFounder n'est pas un organisme qui délivre un diplôme. C'est un outil guidé. Voici ce qu'il fait, avec ses limites :

- **Gratuit** : le questionnaire. Il cherche une idée selon tes réponses. Le détail de l'idée et le plan s'ouvrent avec une formule.
- **Payant** : le détail de ton idée, le prompt à coller dans un outil d'IA et, à partir de la formule 1 mois, les étapes de mise en ligne. Le plan marketing et les scripts vidéo commencent à la formule 3 mois. Le coach IA et l'accompagnement sont dans la formule à vie.
- **Prix** : ils sont sur la [page des tarifs](/tarifs). Les formules 1 semaine, 1 mois et 3 mois se renouvellent automatiquement jusqu'à ce que tu résilies.
- **Remboursement** : à l'achat, tu renonces au délai de 14 jours. À la place, il y a une garantie de 48 heures, sur le premier paiement seulement. Elle demande de publier au moins 3 vidéos par jour pendant deux jours pour promouvoir ton SaaS, de n'avoir fait aucune vente, de ne pas avoir résilié et de faire la demande dans les 48 heures. Lis [toutes les conditions](/remboursement) avant de payer.
- **Résultat** : aucun revenu n'est garanti.
- **Âge** : le service est réservé aux personnes de 16 ans ou plus.

Un prix de bienvenue s'affiche pendant 10 minutes, dès la première fois que tu vois les tarifs. Si tu as besoin d'un formateur qui corrige ton travail en direct ou d'une certification, cherche plutôt une offre qui le prévoit clairement.

## Comment décider

- **Tu n'as rien essayé** : fais le test de 7 jours. Ne paie rien.
- **Tu as un blocage précis** : cherche une réponse gratuite, puis une aide courte sur ce point.
- **Tu veux un chemin tout prêt** : compare deux ou trois offres avec les huit sujets et les cinq questions.
- **Tu as besoin d'un humain** : paie pour des retours sur ton projet, pas pour plus de vidéos.

Si tu veux avancer seul dès maintenant, suis notre guide pour [créer un SaaS sans coder](/blog/creer-un-saas-sans-coder).`,
    faq: [
      {
        q: "Quelle est la meilleure formation pour créer un SaaS avec l'IA ?",
        a: "Il n'y a pas une meilleure formation pour tout le monde. Choisis celle qui règle ton blocage précis, montre un programme détaillé, donne une date de mise à jour et explique clairement ses conditions de remboursement. SaaSFounder vend aussi un produit dans ce domaine : nous ne sommes pas un comparateur neutre.",
      },
      {
        q: "Peut-on apprendre à créer un SaaS gratuitement ?",
        a: "Oui. Les cours et les documentations officielles permettent d'apprendre les bases sans payer. En revanche, certains outils, le nom de domaine et les frais de paiement peuvent coûter de l'argent quand tu lances ton projet.",
      },
      {
        q: "Faut-il apprendre à coder avant d'utiliser l'IA ?",
        a: "Non, tu peux commencer sans savoir coder. Mais apprends à tester ton application, à lire un message d'erreur et à vérifier qui a accès aux données. Pour un outil qui gère des informations sensibles, fais vérifier le projet par un développeur.",
      },
      {
        q: "Une formation peut-elle garantir des clients ?",
        a: "Non. Elle peut t'apprendre une méthode, mais les ventes dépendent du problème choisi, du produit, du prix et de ton travail pour trouver des clients.",
      },
    ],
  },
];
