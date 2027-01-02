import type { ContactReply } from "@/lib/contact/reply";
import { SITE_URL } from "@/lib/site";

const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The assistant's answer by email, in the layout of the team's own emails. */
export function replyEmail(reply: ContactReply) {
  const button = reply.steps.find((s) => s.href);
  const href = `${SITE_URL}${button?.href ?? "/connexion"}`;
  const cta = button?.cta ?? "Ouvrir mon espace";
  const sign = "L'assistant SaaSFounder (réponse automatique)";
  const p = (html: string) => `<p style="margin:0 0 16px;font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:#111111">${html}</p>`;
  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#f4f4f5;padding:24px 12px"><table role="presentation" align="center" width="100%" style="max-width:520px;background:#ffffff;border-radius:12px"><tr><td style="padding:28px 24px">
${p("Salut,")}
${p(escape(reply.body).replace(/\n/g, "<br>"))}
${reply.steps.map((s, i) => p(`<b>${i + 1}. ${escape(s.title)}</b><br>${escape(s.text)}`)).join("\n")}
<a href="${href}" style="display:block;background:#111111;color:#ffffff;text-decoration:none;text-align:center;font-family:Arial,sans-serif;font-size:16px;font-weight:bold;padding:15px 20px;border-radius:10px;margin:8px 0 20px">${escape(cta)}</a>
${p(sign)}
</td></tr></table></body></html>`;
  const text = ["Salut,", reply.body, ...reply.steps.map((s, i) => `${i + 1}. ${s.title}\n${s.text}`), `${cta} : ${href}`, sign].join("\n\n");
  return { subject: reply.title, html, text };
}
