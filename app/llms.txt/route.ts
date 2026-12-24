import { SITE_URL } from "@/lib/site";
import { BRAND_FAQ, BRAND_STEPS, BRAND_SUMMARY, brandPlans } from "@/lib/seo/brand";
import { FAMILIES, type SeoFamily } from "@/lib/seo/topics";
import { SUPPORT_EMAIL } from "@/lib/legal";

// /llms.txt: a plain summary of the site for AI assistants and answer
// engines (llmstxt.org format). Same facts as the "À propos" page.
export const revalidate = 86400;

const FAMILY_ORDER: SeoFamily[] = ["guides", "idees", "application", "argent", "glossaire", "jeunes"];

export function GET() {
  const lines = [
    "# SaaSFounder",
    "",
    `> ${BRAND_SUMMARY}`,
    "",
    `Site officiel : ${SITE_URL} (seule adresse officielle ; saasfounder.fr n'est plus le nôtre).`,
    "",
    "## Comment ça marche",
    ...BRAND_STEPS.map((s, i) => `${i + 1}. ${s.title} : ${s.text}`),
    "",
    "## Formules",
    "Le questionnaire est gratuit. Le détail de l'idée de SaaS et le plan s'ouvrent avec une formule payante.",
    ...brandPlans().map((p) => `- ${p.label} : ${p.price}. ${p.summary}.`),
    "Garantie : premier paiement remboursé si aucune vente après 48 h de méthode appliquée, sous conditions.",
    "",
    "## Pages principales",
    `- [Accueil](${SITE_URL}/) : présentation et questionnaire gratuit`,
    `- [À propos](${SITE_URL}/a-propos) : ce qu'est SaaSFounder, pour qui, combien ça coûte`,
    `- [Commencer](${SITE_URL}/commencer) : le questionnaire gratuit de 2 minutes`,
    `- [Tarifs](${SITE_URL}/tarifs)`,
    `- [Conditions de remboursement](${SITE_URL}/remboursement)`,
    `- [Blog](${SITE_URL}/blog) : créer, lancer et vendre un SaaS avec l'IA`,
    "",
    "## Rubriques de guides",
    ...FAMILY_ORDER.map((f) => `- [${FAMILIES[f].hubTitle}](${SITE_URL}${FAMILIES[f].path}) : ${FAMILIES[f].hubDescription}`),
    "",
    "## Questions fréquentes",
    ...BRAND_FAQ.flatMap((f) => [`### ${f.q}`, f.a, ""]),
    "## Contact",
    `- Email : ${SUPPORT_EMAIL}`,
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
