import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  alternates: { canonical: "/confidentialite" },
  title: "Politique de confidentialité — SaaSFounder",
};

export default function ConfidentialitePage() {
  return (
    <LegalPage title="Politique de confidentialité" updatedAt="17 septembre 2026">
      <p>
        Cette page explique quelles données SaaSFounder collecte, pourquoi, et avec qui elles sont
        partagées.
      </p>

      <section>
        <h2>1. Données collectées</h2>
        <ul>
          <li>Prénom, email et mot de passe (hashé) lors de la création de ton compte.</li>
          <li>
            Tes réponses au questionnaire (situation, objectifs, idée de SaaS, etc.), pour personnaliser
            ton prompt et tes conseils.
          </li>
          <li>Ton avancée dans l&apos;espace (checklist, outil choisi, canal marketing).</li>
          <li>
            Des statistiques de visite internes : pages vues, étapes du questionnaire, boutons clés
            (formule choisie, idée enregistrée...), type d&apos;appareil, pays et site d&apos;origine. Elles
            servent uniquement à améliorer SaaSFounder et ne sont partagées avec personne.
          </li>
          <li>
            Si tu connectes ta clé Stripe pour suivre ton MRR, cette clé est stockée de façon à n&apos;être
            lisible que par nos serveurs, jamais par un autre utilisateur ni transmise à un tiers autre
            que Stripe lui-même.
          </li>
          <li>
            Si tu rejoins le programme créateurs : ton nom, ton @ TikTok, ton numéro de téléphone, tes
            coordonnées de paiement et les liens de tes vidéos (avec leurs vues publiques). Ils servent
            uniquement à te contacter et à te payer, et ne sont visibles que par l&apos;équipe SaaSFounder.
          </li>
        </ul>
      </section>

      <section>
        <h2>2. Avec qui tes données sont partagées</h2>
        <ul>
          <li><strong>Supabase</strong> : hébergement de la base de données et de l&apos;authentification.</li>
          <li>
            <strong>Anthropic (Claude)</strong> : ton idée de SaaS, tes messages à l&apos;assistant et,
            pendant le questionnaire, tes réponses (sans ton nom ni ton email) lui sont transmis pour
            trouver ton idée et générer tes prompts et réponses.
          </li>
          <li>
            <strong>Stripe</strong> : traitement des paiements, si tu souscris un abonnement, ou lecture
            de ton propre compte Stripe si tu le connectes pour suivre ton MRR.
          </li>
          <li>
            <strong>Vercel</strong> : hébergement de l&apos;application.
          </li>
        </ul>
        <p>Nous ne vendons aucune donnée à des tiers.</p>
        <p>
          <strong>Sites de nos membres.</strong> Un membre peut brancher son propre site à son espace pour compter ses
          visites. Nous traitons alors, pour son compte, les pages vues, les boutons cliqués, la provenance, le type
          d&apos;appareil et le pays, reliés à un identifiant aléatoire : ni nom, ni email, ni adresse IP, ni texte saisi. Ces
          données sont effacées après 90 jours et ne servent qu&apos;à ce membre.
        </p>
      </section>

      <section>
        <h2>3. Cookies</h2>
        <p>
          Seuls des cookies techniques nécessaires à la connexion (session Supabase) sont utilisés. Pour
          nos statistiques de visite internes, ton navigateur garde un identifiant aléatoire (stockage
          local), qui ne sert qu&apos;à relier tes visites entre elles. Pas de cookies publicitaires ni de
          traceurs tiers. Tu choisis à ta première visite (bandeau « Accepter » ou « Refuser ») : si tu
          refuses, cet identifiant n&apos;est plus gardé d&apos;une visite à l&apos;autre. Pour changer d&apos;avis, efface
          les données du site dans ton navigateur : le bandeau reviendra.
        </p>
      </section>

      <section>
        <h2>4. Tes droits</h2>
        <p>
          Tu peux demander l&apos;accès, la correction ou la suppression de tes données à tout moment
          en nous contactant depuis l&apos;assistant intégré à ton espace. La suppression de ton compte
          entraîne la suppression de tes réponses et de ton avancée.
        </p>
      </section>

      <section>
        <h2>5. Conservation</h2>
        <p>
          Tes données sont conservées tant que ton compte est actif. Si tu supprimes ton compte, elles
          sont supprimées de nos bases dans un délai raisonnable.
        </p>
      </section>
    </LegalPage>
  );
}
