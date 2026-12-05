import { formatEuros, payoutLabel } from "@/lib/creators/program";

// Sent to a creator when the admin marks their weekly payment as done.

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function paidEmail(creator: { name: string; token: string; payout_method: string }, amountCents: number, origin: string) {
  const first = creator.name.trim().split(/\s+/)[0] || "toi";
  const page = `${origin}/createurs/${creator.token}`;
  const amount = formatEuros(amountCents);
  const subject = `💸 Tu as été payé : ${amount}`;
  const lines = [
    `Salut ${first} !`,
    `C'est bon : on vient de t'envoyer ${amount} par ${payoutLabel(creator.payout_method)}. Selon ta banque, ça peut prendre 1 à 2 jours pour arriver.`,
    "Merci pour tes vidéos cette semaine. On paie tous les dimanches : continue à poster, chaque vue compte.",
  ];
  const text = [...lines, "", `Ton récap : ${page}`, "", "Un souci avec ce paiement ? Réponds à cet email."].join("\n");
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:16px;line-height:1.55;color:#111;max-width:520px">
${lines.map((l) => `<p style="margin:0 0 14px">${escapeHtml(l)}</p>`).join("\n")}
<p style="margin:22px 0"><a href="${page}" style="background:#111;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">Voir mon récap</a></p>
<p style="margin:28px 0 0;font-size:12px;color:#888">Un souci avec ce paiement ? Réponds à cet email.</p>
</div>`;
  return { subject, text, html };
}
