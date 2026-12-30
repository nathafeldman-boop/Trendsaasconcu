// The automatic paywall reminder (app/api/checkout/relance): one email, one
// hour after someone left the plans page without paying, with -20 % for 48 h.
// A refused payment gets -30 % instead. Each button opens Stripe with the discount already applied.

import { couponPercent, emailOfferPrice, FAILED_PAYMENT_COUPON, RELANCE_COUPON, type EMAIL_OFFER_PLANS } from "@/lib/stripe/email-offer";

const BASE = "https://www.saasfounder.eu/api/checkout/offre";

function deadline(expiresAt: Date) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long", day: "numeric", month: "long", hour: "numeric" })
    .format(expiresAt)
    .replace(" à ", ", ");
}

function esc(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function paywallRelanceEmail(firstName: string | null, token: string, expiresAt: Date, kind: "left" | "failed" | "campaign" = "left") {
  const failed = kind === "failed";
  const percent = couponPercent(failed ? FAILED_PAYMENT_COUPON : RELANCE_COUPON);
  const raw = (firstName ?? "").trim().split(" ")[0];
  const name = /^[A-Za-zÀ-ÿ'’-]{2,20}$/.test(raw) ? raw[0].toUpperCase() + raw.slice(1).toLowerCase() : "";
  const hi = name ? `Salut ${name},` : "Salut,";
  const until = deadline(expiresAt);
  const link = (plan: string) => `${BASE}?t=${token}&plan=${plan}`;
  const offer = (plan: (typeof EMAIL_OFFER_PLANS)[number]) => {
    const { label, before, now } = emailOfferPrice(plan, percent);
    return `${label} · ${now} au lieu de ${before}`;
  };
  const button = (plan: string, label: string, dark: boolean) =>
    `<tr><td bgcolor="${dark ? "#111111" : "#f4f4f5"}" style="background-color:${dark ? "#111111" : "#f4f4f5"};border-radius:10px;text-align:center"><a href="${link(plan)}" style="display:block;padding-top:15px;padding-bottom:15px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:20px;color:${dark ? "#ffffff" : "#111111"};font-weight:bold;text-decoration:none">${label}</a></td></tr><tr><td style="height:10px;font-size:1px;line-height:1px">&nbsp;</td></tr>`;
  const p = (text: string) => `<p style="margin:0 0 14px 0;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:24px;color:#111111">${text}</p>`;

  const subject = kind === "campaign" ? "🎁 -20 % pour lancer ton SaaS, pendant 48 h" : failed ? `🎁 Ton paiement n'est pas passé : -${percent} % pour toi, 48 h` : "🎁 -20 % pour toi, pendant 48 h";
  const intro = kind === "campaign"
    ? "Tu t'es inscrit sur SaaSFounder, mais tu n'as pas encore lancé ton SaaS. Pour bien commencer l'année : <b>-20 % sur toutes les offres</b>. Ton idée, ton site et, à partir de la formule 1 mois, ta nouvelle page Visiteurs : tu vois en direct qui vient sur ton SaaS et où tu perds les gens."
    : failed
    ? `On a vu que ton paiement n'est pas passé, ça arrive. Pour t'aider à te lancer, on baisse le prix : <b>-${percent} % sur toutes les offres SaaSFounder</b>.`
    : "Tu es allé jusqu'à la page des formules, mais tu ne t'es pas lancé. Pour t'aider à passer le cap : <b>-20 % sur toutes les offres SaaSFounder</b>.";
  const tip = "💡 Si ta carte bloque : valide le paiement dans l'appli de ta banque, ou paie avec <b>PayPal</b> (bouton jaune en haut de la page de paiement).";
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body style="margin:0;padding:0;background-color:#f4f4f5">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f4f5"><tr><td align="center" style="padding-top:24px;padding-bottom:24px;padding-left:12px;padding-right:12px">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="max-width:520px;background-color:#ffffff;border-radius:16px"><tr><td style="padding-top:28px;padding-bottom:28px;padding-left:24px;padding-right:24px">
${p(esc(hi))}
${p(intro)}
<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#fef2f2" style="background-color:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding-top:12px;padding-bottom:12px;padding-left:14px;padding-right:14px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:24px;color:#991b1b"><b>⏳ Tu as 48 h pour en profiter :</b> jusqu'à ${esc(until)}. Après, c'est fini.</td></tr></table>
<p style="margin:18px 0 16px 0;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:24px;color:#111111">Clique sur ton offre : la réduction est <b>déjà appliquée</b>, tu n'as plus qu'à payer. Juste après, tu arrives directement dans ton espace premium.</p>
<table width="100%" cellpadding="0" cellspacing="0" border="0">${button("quarterly", `${offer("quarterly")} (la plus choisie)`, true)}${button("monthly", offer("monthly"), false)}${button("weekly", offer("weekly"), false)}${button("lifetime", offer("lifetime"), false)}</table>
${p("La réduction porte sur le premier paiement. Les formules à la semaine, 1 mois et 3 mois se renouvellent ensuite au prix d'origine, résiliables en un clic.")}
${failed ? p(tip) : ""}
${p("🛡️ <b>Satisfait ou remboursé</b> : pas de résultat sous 48 h, tu es remboursé en totalité (conditions sur saasfounder.eu/remboursement).")}
${p("Nathanaël, SaaSFounder")}
</td></tr></table>
<p style="margin:16px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#888888">Tu ne veux plus recevoir nos emails ? Réponds STOP.</p>
</td></tr></table></body></html>`;
  const text = [
    hi,
    "",
    intro.replace(/<\/?b>/g, ""),
    "",
    `⏳ Tu as 48 h pour en profiter : jusqu'à ${until}. Après, c'est fini.`,
    "",
    "La réduction est déjà appliquée, tu n'as plus qu'à payer :",
    `${offer("quarterly")} (la plus choisie) : ${link("quarterly")}`,
    `${offer("monthly")} : ${link("monthly")}`,
    `${offer("weekly")} : ${link("weekly")}`,
    `${offer("lifetime")} : ${link("lifetime")}`,
    "La réduction porte sur le premier paiement. Les abonnements se renouvellent ensuite au prix d'origine, résiliables en un clic.",
    "",
    ...(failed ? [tip.replace(/<\/?b>/g, ""), ""] : []),
    "Satisfait ou remboursé : pas de résultat sous 48 h, tu es remboursé en totalité (conditions sur saasfounder.eu/remboursement).",
    "",
    "Nathanaël, SaaSFounder",
    "",
    "Tu ne veux plus recevoir nos emails ? Réponds STOP.",
  ].join("\n");
  return { subject, html, text };
}
