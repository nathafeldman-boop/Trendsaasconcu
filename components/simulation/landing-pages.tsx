"use client";

import { Check, ChevronDown, Star } from "lucide-react";

// The six landing pages the simulation "generates": each a real-looking site
// for its SaaS, with its own palette, type and product preview. Laid out with
// container queries so they read the same in the phone frame and on a computer.
// No fake customers or reviews: product facts only.

type Theme = {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  accentText: string;
  soft: string;
  /** Heading font class. */
  heading: string;
};

type Landing = {
  name: string;
  theme: Theme;
  nav: string[];
  badge: string;
  headline: [string, string];
  sub: string;
  cta: string;
  trust: string;
  steps: { title: string; text: string }[];
  features: { title: string; text: string }[];
  facts: { value: string; label: string }[];
  plan: { name: string; items: string[] };
  faq: { q: string; a: string }[];
  closing: string;
};

const light = (accent: string, soft: string, extra: Partial<Theme> = {}): Theme => ({
  bg: "#ffffff",
  surface: "#f7f7f8",
  text: "#0b0b0f",
  muted: "#5b5d66",
  border: "rgba(10,10,20,0.09)",
  accent,
  accentText: "#ffffff",
  soft,
  heading: "font-display",
  ...extra,
});

const dark = (accent: string, soft: string, extra: Partial<Theme> = {}): Theme => ({
  bg: "#0b0b10",
  surface: "#15151c",
  text: "#f5f5f7",
  muted: "#a0a2ad",
  border: "rgba(255,255,255,0.09)",
  accent,
  accentText: "#0b0b10",
  soft,
  heading: "font-display",
  ...extra,
});

export const LANDINGS: Record<string, Landing> = {
  RelanceFacture: {
    name: "RelanceFacture",
    theme: light("#2563eb", "#eef3ff"),
    nav: ["Fonctionnalités", "Tarifs", "FAQ"],
    badge: "Nouveau · relances par SMS",
    headline: ["Tes factures impayées,", "relancées toutes seules."],
    sub: "Importe tes factures, choisis le ton. RelanceFacture relance tes clients au bon moment, par e-mail et SMS, jusqu'au paiement.",
    cta: "Essayer 14 jours gratuits",
    trust: "Sans carte bancaire · prêt en 2 minutes",
    steps: [
      { title: "Importe tes factures", text: "Un fichier CSV ou ton outil de facturation, et tout est là." },
      { title: "Choisis ta séquence", text: "J+1 poli, J+7 ferme, J+15 mise en demeure : tu valides les textes." },
      { title: "Encaisse", text: "Un lien de paiement dans chaque relance. Le suivi se met à jour seul." },
    ],
    features: [
      { title: "Relances automatiques", text: "E-mail et SMS envoyés à la bonne date, sans y penser." },
      { title: "Lien de paiement intégré", text: "Ton client paie en un clic, par carte ou virement." },
      { title: "Tableau de bord clair", text: "Ce qui est dû, ce qui est en retard, ce qui est encaissé." },
      { title: "Ton ton, tes mots", text: "Modèles modifiables, du plus cordial au plus ferme." },
    ],
    facts: [
      { value: "2 min", label: "pour démarrer" },
      { value: "3", label: "relances par défaut" },
      { value: "24/7", label: "suivi des paiements" },
    ],
    plan: { name: "Pro", items: ["Factures illimitées", "Relances e-mail et SMS", "Lien de paiement", "Support par e-mail"] },
    faq: [
      { q: "Mes clients sauront que c'est automatique ?", a: "Non : les relances partent de ton adresse, avec ta signature." },
      { q: "Je peux arrêter une relance ?", a: "Oui, en un clic, facture par facture." },
      { q: "Il y a un engagement ?", a: "Aucun. Tu résilies quand tu veux." },
    ],
    closing: "Arrête de courir après ton argent.",
  },
  AvisBoost: {
    name: "AvisBoost",
    theme: light("#16a34a", "#ecfdf3", { surface: "#f6faf7" }),
    nav: ["Comment ça marche", "Tarifs", "FAQ"],
    badge: "Pour les commerces de quartier",
    headline: ["Plus d'avis Google,", "sans rien demander."],
    sub: "Après chaque visite, tes clients reçoivent un SMS sympa pour laisser un avis. L'IA répond pour toi. Ta note monte, toi tu bosses.",
    cta: "Lancer mes avis",
    trust: "Sans engagement · installation en 5 minutes",
    steps: [
      { title: "Connecte ta fiche Google", text: "On récupère ta note et tes avis existants." },
      { title: "Ajoute tes clients", text: "Depuis ta caisse, un QR code ou un simple numéro." },
      { title: "Regarde ta note grimper", text: "Les SMS partent seuls, les réponses aussi." },
    ],
    features: [
      { title: "SMS après chaque visite", text: "Le bon message, au bon moment, avec le lien direct." },
      { title: "Réponses écrites par l'IA", text: "Polies, personnalisées, validées par toi si tu veux." },
      { title: "Alerte avis négatif", text: "Tu es prévenu avant qu'il ne fasse du tort." },
      { title: "Suivi de ta note", text: "Ta progression semaine après semaine." },
    ],
    facts: [
      { value: "5 min", label: "d'installation" },
      { value: "1 SMS", label: "par visite" },
      { value: "100 %", label: "des avis répondus" },
    ],
    plan: { name: "Commerce", items: ["SMS d'avis illimités", "Réponses IA", "Alertes avis négatifs", "1 établissement"] },
    faq: [
      { q: "C'est autorisé par Google ?", a: "Oui : on demande un avis à tous tes clients, sans filtrer ni récompenser." },
      { q: "Je dois installer quelque chose ?", a: "Non, tout se passe dans ton navigateur." },
      { q: "Et si j'ai plusieurs boutiques ?", a: "Ajoute-les depuis ton espace, chacune a son tableau de bord." },
    ],
    closing: "Ta meilleure pub, ce sont tes clients.",
  },
  AgendaCoiff: {
    name: "AgendaCoiff",
    theme: light("#db2777", "#fdf0f6", { bg: "#fffaf6", surface: "#ffffff", heading: "font-serif" }),
    nav: ["Le salon en ligne", "Tarifs", "FAQ"],
    badge: "Coiffeurs · barbiers · instituts",
    headline: ["Ton salon réservé", "en ligne, 24 h/24."],
    sub: "Tes clients réservent en 30 secondes, reçoivent un rappel la veille et laissent un acompte. Fini le téléphone qui sonne pendant les coupes.",
    cta: "Créer mon agenda",
    trust: "Gratuit 14 jours · aucune carte demandée",
    steps: [
      { title: "Ajoute tes prestations", text: "Coupe, couleur, barbe : prix et durée en deux clics." },
      { title: "Partage ton lien", text: "Sur Instagram, Google et ta vitrine avec le QR code." },
      { title: "Reçois les rendez-vous", text: "Ton agenda se remplit, les rappels partent seuls." },
    ],
    features: [
      { title: "Réservation en 30 secondes", text: "Sans compte, depuis le téléphone de ton client." },
      { title: "Rappels SMS anti-lapin", text: "La veille et le matin, automatiquement." },
      { title: "Acompte à la réservation", text: "Les rendez-vous non honorés ne te coûtent plus rien." },
      { title: "Agenda d'équipe", text: "Chaque coiffeur gère ses créneaux." },
    ],
    facts: [
      { value: "30 s", label: "pour réserver" },
      { value: "2", label: "rappels par rendez-vous" },
      { value: "24/7", label: "prise de rendez-vous" },
    ],
    plan: { name: "Salon", items: ["Rendez-vous illimités", "Rappels SMS", "Acompte en ligne", "Jusqu'à 5 collaborateurs"] },
    faq: [
      { q: "Mes clients doivent créer un compte ?", a: "Non, un prénom et un numéro suffisent." },
      { q: "Je peux bloquer des créneaux ?", a: "Oui, pauses, congés et jours fériés en un geste." },
      { q: "L'acompte est obligatoire ?", a: "C'est toi qui choisis, prestation par prestation." },
    ],
    closing: "Coiffe. On s'occupe du reste.",
  },
  MenuFlash: {
    name: "MenuFlash",
    theme: dark("#fb923c", "rgba(251,146,60,0.12)"),
    nav: ["Le menu", "Tarifs", "FAQ"],
    badge: "Traduit en 12 langues",
    headline: ["Ton menu en QR code,", "compris par tous."],
    sub: "Un menu beau sur téléphone, traduit automatiquement pour tes clients étrangers, et modifiable en un clic quand un plat est épuisé.",
    cta: "Créer mon menu",
    trust: "Prêt pour le service de ce soir",
    steps: [
      { title: "Envoie ta carte", text: "Une photo de ton menu suffit, on la met en page." },
      { title: "Imprime ton QR code", text: "Sur les tables, en vitrine, sur l'addition." },
      { title: "Mets à jour en direct", text: "Plat du jour, rupture, nouveau prix : c'est immédiat." },
    ],
    features: [
      { title: "12 langues automatiques", text: "Chaque client lit la carte dans sa langue." },
      { title: "Modifiable en 1 clic", text: "Depuis ton téléphone, en plein service." },
      { title: "Plats mis en avant", text: "Les suggestions du chef en haut de la carte." },
      { title: "Allergènes clairs", text: "Affichés sur chaque plat, comme la loi le demande." },
    ],
    facts: [
      { value: "12", label: "langues" },
      { value: "1 clic", label: "pour modifier" },
      { value: "0", label: "réimpression" },
    ],
    plan: { name: "Restaurant", items: ["Menus illimités", "Traduction en 12 langues", "QR codes à imprimer", "Mises à jour en direct"] },
    faq: [
      { q: "Mes clients doivent télécharger une appli ?", a: "Non, ils scannent et la carte s'ouvre." },
      { q: "La traduction est fiable ?", a: "Oui, et tu peux corriger n'importe quel plat." },
      { q: "Je garde ma carte papier ?", a: "Si tu veux : les deux vont très bien ensemble." },
    ],
    closing: "Une carte qui parle toutes les langues.",
  },
  CoachPlan: {
    name: "CoachPlan",
    theme: dark("#a78bfa", "rgba(167,139,250,0.14)", { bg: "#0a0910", surface: "#14121d" }),
    nav: ["Pour les coachs", "Tarifs", "FAQ"],
    badge: "Coaching sportif",
    headline: ["Tes programmes,", "envoyés et suivis seuls."],
    sub: "Crée les programmes de tes clients en quelques minutes avec l'IA, suis chaque séance et encaisse ton abonnement, au même endroit.",
    cta: "Commencer gratuitement",
    trust: "Sans carte bancaire · tes 3 premiers clients offerts",
    steps: [
      { title: "Ajoute un client", text: "Objectif, niveau, matériel : 1 minute." },
      { title: "Génère son programme", text: "L'IA propose, tu ajustes, il reçoit." },
      { title: "Suis ses progrès", text: "Séances faites, charges, ressenti : tout remonte." },
    ],
    features: [
      { title: "Programmes générés par l'IA", text: "Adaptés à l'objectif et au niveau de chacun." },
      { title: "Suivi des séances", text: "Ton client coche, tu vois tout en direct." },
      { title: "Paiement intégré", text: "L'abonnement de tes clients prélevé chaque mois." },
      { title: "Messagerie", text: "Fini les notes vocales perdues sur WhatsApp." },
    ],
    facts: [
      { value: "5 min", label: "par programme" },
      { value: "1", label: "seul outil" },
      { value: "100 %", label: "des séances suivies" },
    ],
    plan: { name: "Coach", items: ["Clients illimités", "Programmes IA", "Paiement des abonnements", "Appli client incluse"] },
    faq: [
      { q: "Mes clients ont une appli ?", a: "Oui, un lien suffit, sans rien installer." },
      { q: "Je garde la main sur les programmes ?", a: "Toujours : l'IA propose, tu décides." },
      { q: "Comment je suis payé ?", a: "Directement sur ton compte, chaque mois." },
    ],
    closing: "Coache plus de monde, sans y passer tes soirées.",
  },
  AnnonceImmo: {
    name: "AnnonceImmo",
    theme: light("#0e7490", "#ecfeff", { bg: "#fbfbf9", heading: "font-serif" }),
    nav: ["Exemples", "Tarifs", "FAQ"],
    badge: "Pour les agents immobiliers",
    headline: ["Une annonce qui vend,", "écrite en 10 secondes."],
    sub: "Dépose tes photos et les infos du bien : AnnonceImmo écrit une annonce claire et vendeuse, en français et en anglais, prête à publier.",
    cta: "Écrire ma première annonce",
    trust: "5 annonces offertes · sans engagement",
    steps: [
      { title: "Dépose tes photos", text: "Et quelques infos : surface, pièces, quartier." },
      { title: "L'IA rédige", text: "Titre, description, points forts, en 10 secondes." },
      { title: "Publie partout", text: "Copie en un clic vers tes portails habituels." },
    ],
    features: [
      { title: "Annonce écrite d'après les photos", text: "Les vrais atouts du bien, sans formules creuses." },
      { title: "Version anglaise incluse", text: "Pour les acheteurs étrangers et les expatriés." },
      { title: "Ton de ton agence", text: "Sobre, chaleureux ou haut de gamme." },
      { title: "Mentions obligatoires", text: "DPE et honoraires bien placés, à vérifier par toi." },
    ],
    facts: [
      { value: "10 s", label: "par annonce" },
      { value: "2", label: "langues" },
      { value: "1 clic", label: "pour publier" },
    ],
    plan: { name: "Agence", items: ["Annonces illimitées", "Français et anglais", "Ton personnalisé", "3 agents inclus"] },
    faq: [
      { q: "Je peux modifier l'annonce ?", a: "Bien sûr, chaque phrase est modifiable." },
      { q: "Ça marche pour la location ?", a: "Oui, vente comme location." },
      { q: "Mes photos sont partagées ?", a: "Jamais : elles restent dans ton espace." },
    ],
    closing: "Plus de visites, moins de temps à écrire.",
  },
};

/* ───────────── product previews, one per SaaS ───────────── */

function Preview({ id, t }: { id: string; t: Theme }) {
  const card = { background: t.surface, borderColor: t.border };
  if (id === "RelanceFacture") {
    const rows = [
      { c: "Studio Lumen", a: "1 200 €", s: "Payée", ok: true },
      { c: "Atelier Nord", a: "680 €", s: "Relance 2 envoyée", ok: false },
      { c: "Maison Clé", a: "2 450 €", s: "Payée", ok: true },
      { c: "Agence Pixel", a: "390 €", s: "Relance 1 demain", ok: false },
    ];
    return (
      <div className="rounded-[18px] border p-4 shadow-[0_30px_60px_-30px_rgba(37,99,235,0.35)]" style={card}>
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-semibold" style={{ color: t.muted }}>Encaissé ce mois</p>
          <p className="text-[12px] font-semibold" style={{ color: t.accent }}>+ 3 650 €</p>
        </div>
        <p className="mt-1 text-[28px] font-bold tracking-tight" style={{ color: t.text }}>4 720 €</p>
        <div className="mt-3 flex flex-col gap-2">
          {rows.map((r) => (
            <div key={r.c} className="flex items-center justify-between rounded-[12px] bg-white px-3 py-2.5 text-[13px] shadow-sm">
              <span className="font-semibold text-neutral-900">{r.c}</span>
              <span className="flex items-center gap-2">
                <span className="font-semibold text-neutral-900">{r.a}</span>
                <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={r.ok ? { background: "#dcfce7", color: "#15803d" } : { background: t.soft, color: t.accent }}>
                  {r.s}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (id === "AvisBoost") {
    return (
      <div className="grid gap-3 @lg:grid-cols-2">
        <div className="rounded-[18px] border p-4" style={card}>
          <p className="text-[13px] font-semibold" style={{ color: t.muted }}>Ta note Google</p>
          <div className="mt-1 flex items-end gap-2">
            <p className="text-[36px] font-bold leading-none" style={{ color: t.text }}>4,9</p>
            <div className="mb-1 flex text-amber-400">
              {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} className="size-4 fill-current" />
              ))}
            </div>
          </div>
          <div className="mt-4 flex h-16 items-end gap-1.5">
            {[30, 38, 44, 52, 61, 70, 82, 95].map((h, i) => (
              <div key={i} className="flex-1 rounded-t-[4px]" style={{ height: `${h}%`, background: i === 7 ? t.accent : t.soft }} />
            ))}
          </div>
        </div>
        <div className="rounded-[18px] border p-4" style={card}>
          <p className="text-[13px] font-semibold" style={{ color: t.muted }}>SMS envoyé · 18:42</p>
          <div className="mt-2 rounded-[14px] rounded-bl-[4px] bg-white px-3 py-2.5 text-[13px] text-neutral-800 shadow-sm">
            Merci pour ta visite chez Le Fournil ! Un petit avis nous aiderait beaucoup 🙏 avis.link/fournil
          </div>
          <div className="mt-3 rounded-[14px] px-3 py-2.5 text-[13px]" style={{ background: t.soft, color: t.text }}>
            <span className="font-semibold" style={{ color: t.accent }}>Réponse IA :</span> Merci beaucoup, à très vite pour la prochaine fournée !
          </div>
        </div>
      </div>
    );
  }
  if (id === "AgendaCoiff") {
    const slots = ["9:00", "10:30", "11:15", "14:00", "15:30", "17:00"];
    return (
      <div className="rounded-[22px] border p-4" style={card}>
        <div className="flex items-center justify-between">
          <p className={`${t.heading} text-[18px] font-semibold`} style={{ color: t.text }}>Jeudi 12 décembre</p>
          <span className="text-[12px] font-semibold" style={{ color: t.accent }}>4 créneaux libres</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {slots.map((s, i) => (
            <span
              key={s}
              className="rounded-[12px] border py-2.5 text-center text-[14px] font-semibold"
              style={i === 3 ? { background: t.accent, color: "#fff", borderColor: t.accent } : { borderColor: t.border, color: i % 4 === 1 ? "#c4c4c4" : t.text, textDecoration: i % 4 === 1 ? "line-through" : undefined }}
            >
              {s}
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-3 rounded-[14px] px-3 py-2.5" style={{ background: t.soft }}>
          <span className="flex size-8 items-center justify-center rounded-full text-[13px] font-bold text-white" style={{ background: t.accent }}>
            ✓
          </span>
          <span className="text-[13px]" style={{ color: t.text }}>
            <b>Coupe + barbe</b> à 14:00 · acompte de 10 € reçu
          </span>
        </div>
      </div>
    );
  }
  if (id === "MenuFlash") {
    const dishes = [
      { n: "Burrata, tomates anciennes", p: "12 €", tag: "Suggestion" },
      { n: "Risotto aux cèpes", p: "19 €" },
      { n: "Tarte fine aux pommes", p: "8 €" },
    ];
    return (
      <div className="mx-auto w-full max-w-[300px] rounded-[34px] border-[6px] border-neutral-800 bg-[#111117] p-4 shadow-[0_40px_80px_-30px_rgba(251,146,60,0.45)]">
        <div className="flex gap-1.5">
          {["FR", "EN", "ES", "DE", "IT", "中文"].map((l, i) => (
            <span key={l} className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={i === 1 ? { background: t.accent, color: "#111" } : { background: "rgba(255,255,255,0.08)", color: t.muted }}>
              {l}
            </span>
          ))}
        </div>
        <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: t.accent }}>Starters</p>
        <div className="mt-2 flex flex-col gap-2.5">
          {dishes.map((d) => (
            <div key={d.n} className="flex items-start justify-between gap-2 border-b border-white/5 pb-2.5">
              <span>
                <span className="block text-[13px] font-semibold text-white">{d.n}</span>
                {d.tag && <span className="text-[10px] font-bold" style={{ color: t.accent }}>★ {d.tag} du chef</span>}
              </span>
              <span className="text-[13px] font-semibold text-white">{d.p}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (id === "CoachPlan") {
    const days = [
      { d: "Lun", s: "Haut du corps", done: true },
      { d: "Mer", s: "Jambes", done: true },
      { d: "Ven", s: "Full body", done: false },
    ];
    return (
      <div className="rounded-[20px] border p-4" style={card}>
        <div className="flex items-center justify-between">
          <p className="text-[14px] font-semibold" style={{ color: t.text }}>Programme de Sarah · semaine 3</p>
          <span className="text-[12px] font-semibold" style={{ color: t.accent }}>67 %</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-2/3 rounded-full" style={{ background: t.accent }} />
        </div>
        <div className="mt-4 flex flex-col gap-2">
          {days.map((x) => (
            <div key={x.d} className="flex items-center gap-3 rounded-[12px] px-3 py-2.5" style={{ background: "rgba(255,255,255,0.04)" }}>
              <span className="flex size-7 items-center justify-center rounded-full text-[12px] font-bold" style={x.done ? { background: t.accent, color: "#0a0910" } : { border: `1px solid ${t.border}`, color: t.muted }}>
                {x.done ? "✓" : ""}
              </span>
              <span className="text-[13px] font-semibold" style={{ color: t.text }}>
                {x.d} · {x.s}
              </span>
              <span className="ml-auto text-[11px]" style={{ color: t.muted }}>
                {x.done ? "faite" : "à venir"}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  // AnnonceImmo
  return (
    <div className="overflow-hidden rounded-[20px] border shadow-[0_30px_60px_-30px_rgba(14,116,144,0.35)]" style={card}>
      <div className="h-32 bg-[linear-gradient(135deg,#a5f3fc,#0e7490_70%)] p-3">
        <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-neutral-800">T3 · 68 m² · balcon</span>
      </div>
      <div className="p-4">
        <p className={`${t.heading} text-[18px] font-semibold leading-snug`} style={{ color: t.text }}>
          Lumineux T3 avec balcon plein sud, à deux pas du parc
        </p>
        <p className="mt-2 text-[13px] leading-relaxed" style={{ color: t.muted }}>
          Au 4e étage avec ascenseur, ce trois-pièces traversant offre un séjour baigné de lumière, deux chambres au calme et un balcon…
        </p>
        <div className="mt-3 flex gap-2">
          <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: t.soft, color: t.accent }}>FR</span>
          <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: t.soft, color: t.accent }}>EN</span>
          <span className="ml-auto text-[11px] font-semibold" style={{ color: t.muted }}>écrite en 9 s</span>
        </div>
      </div>
    </div>
  );
}

/* ───────────── the page ───────────── */

export function SaasLanding({ id, price, url }: { id: string; price: number; url: string }) {
  const l = LANDINGS[id] ?? LANDINGS.RelanceFacture;
  const t = l.theme;
  const H = t.heading;
  const btn = { background: t.accent, color: t.accentText };
  return (
    <div className="@container" style={{ background: t.bg, color: t.text }}>
      {/* nav */}
      <div className="flex items-center justify-between px-5 py-4 @3xl:px-10" style={{ borderBottom: `1px solid ${t.border}` }}>
        <span className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-[9px] text-[15px] font-bold" style={btn}>
            {l.name[0]}
          </span>
          <span className={`${H} text-[17px] font-bold tracking-tight`}>{l.name}</span>
        </span>
        <span className="hidden items-center gap-6 text-[13px] @2xl:flex" style={{ color: t.muted }}>
          {l.nav.map((n) => (
            <span key={n}>{n}</span>
          ))}
        </span>
        <span className="rounded-full px-3.5 py-2 text-[12.5px] font-semibold" style={btn}>
          Essai gratuit
        </span>
      </div>

      {/* hero */}
      <div className="grid gap-8 px-5 pb-10 pt-8 @3xl:grid-cols-[1.1fr_1fr] @3xl:items-center @3xl:px-10 @3xl:pb-14 @3xl:pt-14">
        <div>
          <span className="inline-flex rounded-full px-3 py-1 text-[11.5px] font-semibold" style={{ background: t.soft, color: t.accent }}>
            {l.badge}
          </span>
          <h2 className={`${H} mt-4 text-[32px] font-bold leading-[1.04] tracking-[-0.03em] @3xl:text-[46px]`}>
            {l.headline[0]} <span style={{ color: t.accent }}>{l.headline[1]}</span>
          </h2>
          <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed" style={{ color: t.muted }}>
            {l.sub}
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <span className="rounded-[12px] px-5 py-3 text-[14px] font-semibold shadow-[0_12px_30px_-12px_currentColor]" style={btn}>
              {l.cta}
            </span>
            <span className="rounded-[12px] border px-5 py-3 text-[14px] font-semibold" style={{ borderColor: t.border }}>
              Voir la démo
            </span>
          </div>
          <p className="mt-3 text-[12px]" style={{ color: t.muted }}>
            {l.trust}
          </p>
        </div>
        <Preview id={id} t={t} />
      </div>

      {/* facts */}
      <div className="mx-5 grid grid-cols-3 rounded-[18px] border py-5 text-center @3xl:mx-10" style={{ borderColor: t.border, background: t.surface }}>
        {l.facts.map((f) => (
          <div key={f.label}>
            <p className={`${H} text-[24px] font-bold`} style={{ color: t.accent }}>
              {f.value}
            </p>
            <p className="text-[12px]" style={{ color: t.muted }}>
              {f.label}
            </p>
          </div>
        ))}
      </div>

      {/* how */}
      <div className="px-5 py-12 @3xl:px-10">
        <p className="text-[12px] font-semibold uppercase tracking-[0.16em]" style={{ color: t.accent }}>
          Comment ça marche
        </p>
        <h3 className={`${H} mt-2 text-[26px] font-bold tracking-[-0.02em]`}>Prêt en trois étapes.</h3>
        <div className="mt-6 grid gap-3 @3xl:grid-cols-3">
          {l.steps.map((s, i) => (
            <div key={s.title} className="rounded-[18px] border p-5" style={{ borderColor: t.border, background: t.surface }}>
              <span className="flex size-8 items-center justify-center rounded-full text-[14px] font-bold" style={btn}>
                {i + 1}
              </span>
              <p className="mt-3 text-[15px] font-semibold">{s.title}</p>
              <p className="mt-1 text-[13.5px] leading-relaxed" style={{ color: t.muted }}>
                {s.text}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* features */}
      <div className="px-5 pb-12 @3xl:px-10">
        <h3 className={`${H} text-[26px] font-bold tracking-[-0.02em]`}>Tout ce qu&apos;il te faut, rien de plus.</h3>
        <div className="mt-6 grid gap-3 @2xl:grid-cols-2">
          {l.features.map((f) => (
            <div key={f.title} className="flex gap-3 rounded-[16px] p-4" style={{ background: t.soft }}>
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full" style={btn}>
                <Check className="size-3.5" strokeWidth={3} />
              </span>
              <span>
                <span className="block text-[15px] font-semibold">{f.title}</span>
                <span className="block text-[13.5px] leading-relaxed" style={{ color: t.muted }}>
                  {f.text}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* pricing */}
      <div className="px-5 pb-12 @3xl:px-10">
        <div className="mx-auto max-w-md rounded-[24px] border-2 p-6 text-center" style={{ borderColor: t.accent, background: t.surface }}>
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em]" style={{ color: t.accent }}>
            {l.plan.name}
          </p>
          <p className={`${H} mt-2 text-[48px] font-bold leading-none`}>
            {price} €<span className="text-[16px] font-medium" style={{ color: t.muted }}> / mois</span>
          </p>
          <p className="mt-2 text-[12.5px]" style={{ color: t.muted }}>
            Sans engagement · résiliable en un clic
          </p>
          <ul className="mt-5 flex flex-col gap-2 text-left text-[14px]">
            {l.plan.items.map((it) => (
              <li key={it} className="flex items-center gap-2.5">
                <Check className="size-4 shrink-0" style={{ color: t.accent }} strokeWidth={3} /> {it}
              </li>
            ))}
          </ul>
          <span className="mt-6 block rounded-[12px] py-3 text-[14px] font-semibold" style={btn}>
            {l.cta}
          </span>
        </div>
      </div>

      {/* faq */}
      <div className="px-5 pb-12 @3xl:px-10">
        <h3 className={`${H} text-[24px] font-bold tracking-[-0.02em]`}>Questions fréquentes</h3>
        <div className="mt-4 flex flex-col gap-2">
          {l.faq.map((f, i) => (
            <div key={f.q} className="rounded-[14px] border px-4 py-3.5" style={{ borderColor: t.border }}>
              <p className="flex items-center justify-between gap-3 text-[14.5px] font-semibold">
                {f.q} <ChevronDown className="size-4 shrink-0" style={{ color: t.muted, transform: i === 0 ? "rotate(180deg)" : undefined }} />
              </p>
              {i === 0 && (
                <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: t.muted }}>
                  {f.a}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* closing */}
      <div className="mx-5 mb-8 rounded-[24px] px-6 py-10 text-center @3xl:mx-10" style={{ background: t.accent, color: t.accentText }}>
        <p className={`${H} text-[26px] font-bold leading-tight tracking-[-0.02em]`}>{l.closing}</p>
        <span className="mt-5 inline-block rounded-[12px] px-5 py-3 text-[14px] font-semibold" style={{ background: t.accentText, color: t.accent }}>
          {l.cta}
        </span>
      </div>

      {/* footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-6 text-[12px] @3xl:px-10" style={{ borderTop: `1px solid ${t.border}`, color: t.muted }}>
        <span>
          © 2026 {l.name} · {url}
        </span>
        <span>Mentions légales · CGV · Contact</span>
      </div>
    </div>
  );
}
