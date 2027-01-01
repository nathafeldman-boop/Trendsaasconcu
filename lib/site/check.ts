import "server-only";
import { fetchPublic } from "@/lib/site/fetch";
import type { Check, SiteReport } from "@/lib/site/types";

// Reads the member's page like a visitor would and says what is missing.
// Plain code, no AI: it costs nothing, so it can run each time they come back.

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", eacute: "é", egrave: "è", agrave: "à", euro: "€", rsquo: "’", laquo: "«", raquo: "»" };
function decode(text: string) {
  return text
    .replace(/&#(x?)([0-9a-f]+);/gi, (whole, hex, n) => {
      const code = parseInt(n, hex ? 16 : 10);
      return code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : whole;
    })
    .replace(/&([a-z]+);/gi, (whole, name) => ENTITIES[name.toLowerCase()] ?? whole)
    .replace(/\s+/g, " ")
    .trim();
}
const strip = (html: string) => decode(html.replace(/<[^>]*>/g, " "));

function attribute(tag: string, name: string) {
  const m = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  return m ? decode(m[2] ?? m[3] ?? m[4] ?? "") : null;
}

function meta(html: string, name: string) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if ((attribute(tag, "name") ?? attribute(tag, "property"))?.toLowerCase() === name) return attribute(tag, "content") || null;
  }
  return null;
}

const MAX_LINES = 150;
function sentences(html: string) {
  const body = html
    .replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<head\b[\s\S]*?<\/head>/i, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");
  return body.split(/<\/?(?:h[1-6]|p|li|div|section|button|a|td|th|br|header|footer|nav|main|ul|ol|form|label|article|summary|details)\b[^>]*>/i).map(strip);
}

/** Sites built in the browser (Lovable, Vite) send an empty page: their sentences are in the script. */
function scriptSentences(js: string) {
  const out: string[] = [];
  for (const m of js.matchAll(/children:\s*(?:\[\s*)?"((?:[^"\\]|\\.){2,300})"/g)) {
    try {
      out.push(decode(JSON.parse(`"${m[1]}"`)));
    } catch {
      // not a plain string
    }
  }
  return out;
}

const clean = (lines: string[]) => [...new Set(lines.map((l) => l.slice(0, 180)).filter((l) => /[a-zà-ÿ]{2}/i.test(l)))].slice(0, MAX_LINES);

const PRICE = /(?:€\s?\d[\d\s]*(?:[.,]\d{1,2})?|\d[\d\s]{0,6}(?:[.,]\d{1,2})?\s?€|\$\s?\d+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?\s?(?:euros?|EUR)\b)/i;
const ACTION = /commenc|essay|essai|inscri|s'inscr|créer|acheter|abonn|démarr|réserv|découvr|télécharg|rejoin|obtenir|start|sign ?up|get |try|buy|subscribe|join|book/i;
const PLACEHOLDER = /lorem ipsum|votre texte ici|your text here|lovable app|create next app|vite \+ react|vite app|my app\b|coming soon|insert .* here|\[(?:nom|prix|email|ton|votre)[^\]]{0,30}\]/i;

const fix = (what: string) => `Sur la page d'accueil de mon site, ${what} Ne change rien d'autre, garde le style actuel et vérifie le résultat sur téléphone.`;

export async function checkSite(address: string): Promise<SiteReport> {
  const empty: SiteReport = {
    url: address, reachable: false, title: null, description: null, h1: null, image: null, price: null,
    buttons: [], lines: [], embeddable: false, ms: 0, checks: [],
  };
  let page;
  try {
    page = await fetchPublic(address);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code ?? (error as Error).message;
    const problem =
      code === "ENOTFOUND" || code === "ENODATA"
        ? "Cette adresse n'existe pas encore. Vérifie l'orthographe, ou attends que ton domaine soit branché."
        : code === "timeout"
          ? "Ton site met plus de 8 secondes à répondre."
          : /CERT|SSL|TLS|ALTNAME/i.test(String(code))
            ? "Le cadenas (https) de ton site n'est pas encore prêt. C'est automatique chez ton hébergeur, réessaie dans une heure."
            : "On n'arrive pas à ouvrir ton site. Ouvre-le dans ton navigateur pour vérifier qu'il marche.";
    return { ...empty, problem };
  }
  if (page.status >= 400) {
    const problem =
      page.status === 401 || page.status === 403
        ? "Ton site refuse les visiteurs (accès protégé). Chez Vercel, va dans Settings, puis Deployment Protection, et mets-le en public."
        : page.status === 404
          ? "Cette adresse affiche « page introuvable »."
          : `Ton site affiche une erreur (${page.status}).`;
    return { ...empty, url: page.url, ms: page.ms, problem };
  }

  const html = page.body;
  let lines = clean(sentences(html));
  let js = "";
  if (lines.join(" ").length < 250) {
    const src = (html.match(/<script\b[^>]*>/gi) ?? []).map((t) => attribute(t, "src")).find((s) => s && /\.js(\?|$)/.test(s) && new URL(s, page.url).host === new URL(page.url).host);
    if (src) {
      js = await fetchPublic(new URL(src, page.url).toString(), { maxBytes: 3_000_000, timeoutMs: 6000 }).then((r) => r.body, () => "");
      lines = clean([...lines, ...scriptSentences(js)]);
    }
  }
  const text = lines.join(" \n ");
  const title = strip(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "") || null;
  const description = meta(html, "description");
  const h1 = strip(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1] ?? "") || null;
  const image = meta(html, "og:image");
  const price = PRICE.exec(text)?.[0]?.trim() ?? null;
  const buttons = clean((html.match(/<(button|a)\b[^>]*>[\s\S]*?<\/\1>/gi) ?? []).map(strip).filter((b) => b.length > 1 && b.length < 50)).slice(0, 20);
  const action = [...buttons, ...(js ? lines.filter((l) => l.length < 40) : [])].find((b) => ACTION.test(b));
  const https = page.url.startsWith("https:");
  const noindex = /noindex/i.test(`${meta(html, "robots") ?? ""} ${page.headers["x-robots-tag"] ?? ""}`);
  const placeholder = PLACEHOLDER.exec(`${title ?? ""} ${text}`)?.[0];
  const legal = /mentions légales|cgv|conditions générales|confidentialité|privacy|terms/i.test(`${text} ${js ? js.slice(0, 2_000_000) : html}`);
  const csp = String(page.headers["content-security-policy"] ?? "");
  const ancestors = /frame-ancestors([^;]*)/i.exec(csp)?.[1];
  const embeddable = https && (ancestors !== undefined ? /(^|\s)(\*|https:)(\s|$)/.test(ancestors) : !page.headers["x-frame-options"]);

  const checks: Check[] = [];
  const add = (id: string, good: boolean, tone: "warn" | "bad", ok: [string, string], ko: [string, string], prompt?: string) =>
    checks.push(good ? { id, tone: "ok", title: ok[0], text: ok[1] } : { id, tone, title: ko[0], text: ko[1], prompt });

  add("placeholder", !placeholder, "bad", ["Pas de texte oublié", "Aucun texte d'exemple n'est resté sur la page."],
    [`Il reste un texte d'exemple : « ${placeholder} »`, "Un visiteur qui voit ça ferme la page."], fix(`remplace le texte d'exemple « ${placeholder} » par un vrai texte sur mon produit, et cherche s'il en reste d'autres.`));
  add("https", https, "bad", ["Site sécurisé", "Le cadenas s'affiche."], ["Pas de cadenas (https)", "Le navigateur prévient que ton site n'est pas sûr. Active le https chez ton hébergeur."]);
  add("phone", Boolean(meta(html, "viewport")), "bad", ["Adapté au téléphone", "La page se règle sur la taille de l'écran."], ["Pas réglé pour le téléphone", "La plupart de tes visiteurs TikTok viennent du téléphone."], fix("ajoute la balise viewport et rends la page confortable sur téléphone."));
  add("action", Boolean(action), "bad", ["Un bouton pour passer à l'action", action ? `On a trouvé « ${action} ».` : ""], ["Pas de bouton clair", "On ne voit pas où cliquer pour commencer."], fix("ajoute un gros bouton visible sans défiler, qui dit ce que le visiteur obtient et mène à l'inscription."));
  add("price", Boolean(price), "warn", ["Le prix est affiché", price ? `On a lu ${price}.` : ""], ["Pas de prix trouvé", "Sans prix, beaucoup de visiteurs partent sans demander."], fix("ajoute une section prix simple, avec ce qui est compris et un bouton pour commencer."));
  add("title", Boolean(title && title.length >= 10 && title.length <= 70), "warn", ["Bon titre pour Google", title ?? ""], [title ? `Titre à revoir : « ${title.slice(0, 80)} »` : "Pas de titre pour Google", "C'est la ligne bleue dans Google : 10 à 70 caractères, avec ce que fait ton SaaS."], fix("mets une balise title de 10 à 70 caractères qui dit ce que fait mon SaaS et pour qui."));
  add("description", Boolean(description && description.length >= 50), "warn", ["Description pour Google", description ?? ""], ["Pas de vraie description", "C'est le texte sous ton titre dans Google."], fix("ajoute une meta description de 120 à 155 caractères qui donne envie de cliquer."));
  add("image", Boolean(image), "warn", ["Image de partage", "Ton lien s'affiche avec une image sur WhatsApp et Instagram."], ["Pas d'image de partage", "Quand quelqu'un envoie ton lien, rien ne s'affiche."], fix("crée une image de partage 1200 × 630 avec le nom et la promesse, et ajoute les balises Open Graph."));
  add("google", !noindex, "bad", ["Visible par Google", "Rien ne bloque Google."], ["Caché à Google", "Une balise « noindex » empêche ton site d'apparaître."], fix("enlève la balise noindex pour que Google puisse afficher mon site."));
  add("legal", legal, "warn", ["Pages légales", "On a trouvé tes mentions légales ou conditions."], ["Pas de pages légales trouvées", "Elles sont obligatoires pour vendre en France : mentions légales, conditions de vente, confidentialité."], fix("ajoute en bas de page des liens vers trois pages à compléter : mentions légales, conditions de vente et confidentialité. Laisse en évidence ce que je dois remplir moi-même."));
  add("speed", page.ms < 2500, "warn", ["Réponse rapide", `${(page.ms / 1000).toFixed(1).replace(".", ",")} s`], [`Un peu lent : ${(page.ms / 1000).toFixed(1).replace(".", ",")} s`, "Au-delà de 3 secondes, les gens repartent."]);
  const order = { bad: 0, warn: 1, ok: 2 };
  checks.sort((a, b) => order[a.tone] - order[b.tone]);

  return { url: page.url, reachable: true, title, description, h1, image: image ? new URL(image, page.url).toString() : null, price, buttons, lines, embeddable, ms: page.ms, checks };
}

/** What a visitor would notice between two reads, in plain words. */
export function siteChanges(before: SiteReport | null, after: SiteReport): string[] {
  if (!before) return [];
  if (before.reachable !== after.reachable) return [after.reachable ? "Ton site répond à nouveau." : "Ton site ne répond plus."];
  if (!after.reachable) return [];
  const out: string[] = [];
  const quote = (s: string | null) => (s ? `« ${s.slice(0, 90)} »` : "rien");
  if (before.title !== after.title) out.push(`Titre : ${quote(before.title)} devient ${quote(after.title)}`);
  if (before.h1 !== after.h1 && (before.h1 || after.h1)) out.push(`Grande phrase : ${quote(before.h1)} devient ${quote(after.h1)}`);
  if (before.price !== after.price) out.push(`Prix : ${before.price ?? "aucun"} devient ${after.price ?? "aucun"}`);
  for (const check of after.checks) {
    const old = before.checks.find((c) => c.id === check.id);
    if (old && old.tone !== "ok" && check.tone === "ok" && check.id !== "speed") out.push(`Corrigé : ${check.title.toLowerCase()}`);
    if (old?.tone === "ok" && check.tone !== "ok" && check.id !== "speed") out.push(`À revoir : ${check.title.toLowerCase()}`);
  }
  const was = new Set(before.lines);
  const now = new Set(after.lines);
  const added = after.lines.filter((l) => !was.has(l) && l.length > 12 && l !== after.h1);
  const removed = before.lines.filter((l) => !now.has(l) && l.length > 12 && l !== before.h1);
  added.slice(0, 4).forEach((l) => out.push(`Ajouté : ${quote(l)}`));
  if (added.length > 4) out.push(`Et ${added.length - 4} autres textes ajoutés`);
  removed.slice(0, 3).forEach((l) => out.push(`Retiré : ${quote(l)}`));
  if (removed.length > 3) out.push(`Et ${removed.length - 3} autres textes retirés`);
  return out;
}
