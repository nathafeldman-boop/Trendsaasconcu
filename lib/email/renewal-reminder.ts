import { euros } from "@/lib/stripe/plans";

// The daily email to a member whose renewal was refused (lib/stripe/renewal-reminders.ts).

const BASE = "https://www.saasfounder.eu/api/checkout/renouvellement";

function esc(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const SUBJECTS = [
  "⚠️ Ton paiement n'est pas passé, ton espace est bloqué",
  "Ton espace SaaSFounder t'attend toujours",
  "Il te manque un paiement pour retrouver ton SaaS",
  "Ton projet est en pause, reprends-le en 1 minute",
];

export function renewalReminderEmail({ firstName, token, amountCents, ended, count }: { firstName: string | null; token: string; amountCents: number; ended: boolean; count: number }) {
  const raw = (firstName ?? "").trim().split(" ")[0];
  const name = /^[A-Za-zÀ-ÿ'’-]{2,20}$/.test(raw) ? raw[0].toUpperCase() + raw.slice(1).toLowerCase() : "";
  const hi = name ? `Salut ${name},` : "Salut,";
  const pay = `${BASE}?t=${token}`;
  const stop = `${pay}&stop=1`;
  const amount = euros(amountCents);
  const lines = [
    `Ta banque a refusé le renouvellement de ton abonnement SaaSFounder (${amount}). Du coup, ton espace est bloqué pour le moment.`,
    ended
      ? "Ton abonnement s'est arrêté, mais ton idée, ton plan et ton avancée sont toujours là. Reprends une formule et tu retrouves tout."
      : "Ton idée, ton plan et ton avancée sont toujours là : dès que le paiement passe, tu retrouves tout.",
  ];
  const tip = "Si ta carte bloque encore : vérifie ton solde, valide le paiement dans l'appli de ta banque, ou utilise une autre carte.";
  const button = ended ? "Reprendre ma formule" : `Payer ${amount} et débloquer mon espace`;
  const p = (text: string) => `<p style="margin:0 0 14px 0;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:24px;color:#111111">${esc(text)}</p>`;
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head><body style="margin:0;padding:0;background-color:#f4f4f5">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f4f5"><tr><td align="center" style="padding:24px 12px">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="max-width:520px;background-color:#ffffff;border-radius:16px"><tr><td style="padding:28px 24px">
${p(hi)}
${lines.map(p).join("\n")}
<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#111111" style="background-color:#111111;border-radius:10px;text-align:center"><a href="${esc(pay)}" style="display:block;padding:15px 12px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:20px;color:#ffffff;font-weight:bold;text-decoration:none">${esc(button)}</a></td></tr><tr><td style="height:18px;font-size:1px;line-height:1px">&nbsp;</td></tr></table>
${p(tip)}
${p("Nathanaël, SaaSFounder")}
</td></tr></table>
<p style="margin:16px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#888888">Tu ne veux plus continuer ? <a href="${esc(stop)}" style="color:#888888">Arrêter ces rappels</a></p>
</td></tr></table></body></html>`;
  const text = [hi, "", ...lines, "", `${button} : ${pay}`, "", tip, "", "Nathanaël, SaaSFounder", "", `Arrêter ces rappels : ${stop}`].join("\n");
  return { subject: SUBJECTS[(Math.max(1, count) - 1) % SUBJECTS.length], html, text };
}
