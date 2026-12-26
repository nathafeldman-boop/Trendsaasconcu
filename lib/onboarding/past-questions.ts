// Questions asked from 9 to 26 December 2026, before the TrendSaaS funnel came
// back. Members who signed up then still have these answers saved: the coach
// and the generators keep reading them (lib/claude/project-context.ts).

export const PAST_QUESTIONS: { id: string; title: string; options: Record<string, string> }[] = [
  {
    id: "dream",
    title: "Quel est ton rêve ultime ?",
    options: { "mille": "Faire mes premiers 1 000 €", "liberte": "Être libre financièrement", "parents": "Mettre mes parents à la retraite", "etudes": "Arrêter mes études" },
  },
  {
    id: "experience",
    title: "Ça fait combien de temps que tu fais du SaaS ?",
    options: { "jamais": "Je n'en ai jamais fait", "3mois": "Ça fait 3 mois", "1an": "Ça fait 1 an", "3ans": "3 ans et plus" },
  },
  {
    id: "living",
    title: "Aujourd'hui, tu gagnes ta vie comment ?",
    options: { "salarie": "Je suis salarié", "independant": "Je suis indépendant", "etudiant": "Je suis étudiant", "entre": "Je suis entre deux choses", "activite": "J'ai déjà une activité" },
  },
  {
    id: "stage",
    title: "Tu en es où avec le business ?",
    options: { "rien": "Je n'ai jamais rien lancé", "abandon": "J'ai lancé, puis abandonné", "vendu": "J'ai déjà vendu quelque chose", "tourne": "J'ai déjà un truc qui tourne" },
  },
  {
    id: "frustration",
    title: "Qu'est-ce qui t'énerve le plus dans ta situation ?",
    options: { "plafond": "Mes revenus sont plafonnés", "temps": "Je n'ai plus de temps à moi", "autres": "Je vois des gens réussir", "peur": "J'ai peur de rater" },
  },
  {
    id: "blocker",
    title: "Qu'est-ce qui t'a arrêté jusqu'ici ?",
    options: { "idees": "Trouver les bonnes idées", "produit": "Construire le produit", "clients": "Trouver les clients", "bout": "Aller au bout" },
  },
  {
    id: "limits",
    title: "Qu'est-ce que tu refuses de faire, même pour l'argent ?",
    options: { "appels": "Passer des appels de vente", "video": "Me montrer en vidéo", "rien": "Rien, je suis prêt à tout" },
  },
  {
    id: "today",
    title: "À quoi t'attends-tu pour aujourd'hui ?",
    options: { "vente": "Générer une première vente", "idee": "Trouver mon idée de SaaS gagnante", "enligne": "Mettre mon premier SaaS en ligne" },
  },
  {
    id: "deeper",
    title: "Au fond, tu cherches quoi ?",
    options: { "seul": "Un business qui tourne tout seul", "quitter": "Quitter ma situation actuelle", "liberte": "Une liberté totale", "prouver": "Prouver que j'en suis capable" },
  },
  {
    id: "deadline",
    title: "D'ici quand ça doit marcher ?",
    options: { "aujourdhui": "Aujourd'hui", "semaine": "Dans une semaine", "2semaines": "Dans 2 semaines", "mois": "Dans 1 mois" },
  },
  {
    id: "audience",
    title: "Tu préfères vendre à qui ?",
    options: { "b2c": "Aux particuliers", "b2b": "Aux professionnels" },
  },
  {
    id: "oneYear",
    title: "Décris en une phrase la situation dans laquelle tu veux être dans 1 an.",
    options: {},
  },
];
