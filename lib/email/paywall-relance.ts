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

export function paywallRelanceEmail(firstName: string | null, token: string, expiresAt: Date, kind: "left" | "failed" | "campaign" | "asked" = "left") {
  const failed = kind === "failed";
  const percent = couponPercent(failed || kind === "asked" ? FAILED_PAYMENT_COUPON : RELANCE_COUPON);
  const raw = (firstName ?? "").trim().split(" ")[0];
  const name = /^[A-Za-zÀ-ÿ'’-]{2,20}$/.test(raw) ? raw[0].toUpperCase() + raw.slice(1).toLowerCase() : "";
  const hi = name ? `Salut ${name},` : "Salut,";
  const until = deadline(expiresAt);
  const link = (plan: string) => `${BASE}?t=${token}&plan=${plan}`;
  const offer = (plan: (typeof EMAIL_OFFER_PLANS)[number]) => {
    const { label, before, now } = emailOfferPrice(plan, percent);
    return plan === "lifetime" ? `${label} · ${now} au lieu de ${before}` : `${label} pour te convaincre · ${now} au lieu de ${before}`;
  };
  const button = (plan: string, label: string, dark: boolean) =>
    `<tr><td bgcolor="${dark ? "#111111" : "#f4f4f5"}" style="background-color:${dark ? "#111111" : "#f4f4f5"};border-radius:10px;text-align:center"><a href="${link(plan)}" style="display:block;padding:13px 10px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:20px;color:${dark ? "#ffffff" : "#111111"};font-weight:bold;text-decoration:none">${label.replace(" · ", "<br>")}</a></td></tr><tr><td style="height:10px;font-size:1px;line-height:1px">&nbsp;</td></tr>`;
  const p = (text: string) => `<p style="margin:0 0 14px 0;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:24px;color:#111111">${text}</p>`;

  // « On a 1 mois pour te convaincre »: the discount is there because they still
  // have to be convinced. Always next to the price, never as a free trial.
  const subject = kind === "asked"
    ? `🎁 Ton code promo : -${percent} %, et on a 1 mois pour te convaincre`
    : failed
    ? `🎁 Paiement pas passé ? -${percent} %, et on a 1 mois pour te convaincre`
    : `🎁 -${percent} % : on a 1 mois pour te convaincre`;
  const why = kind === "asked"
    ? "Tu nous as dit que le prix était un peu cher pour toi, et tu as demandé un code promo. Le voilà, rien que pour toi."
    : kind === "campaign"
    ? "Tu t'es inscrit sur SaaSFounder, mais tu n'as pas encore lancé ton SaaS."
    : failed
    ? "On a vu que ton paiement n'est pas passé, ça arrive."
    : "Tu es allé jusqu'à la page des formules, mais tu ne t'es pas lancé.";
  const intro = `${why} Notre proposition : <b>tu commences à -${percent} %, et on a 1 mois pour te convaincre</b>. Ou 3 mois, c'est toi qui choisis. Si on n'y arrive pas, tu résilies en un clic et tu ne paies rien de plus.`;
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
