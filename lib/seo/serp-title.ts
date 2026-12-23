// Google shows about 60 characters of a title, then cuts it. Generated titles
// are often longer and end with the same formula on hundreds of pages; this
// gives the version sent to Google (<title>), the page keeps its full H1.
// No brand suffix: Google already prints the site name above each result.

const MAX = 62;

/** Always applied: the year goes stale in January, and the formulas repeat on hundreds of pages. */
const FORMULAS: [RegExp, string][] = [
  [/(?: :|,)? le guide (?:en )?2026$/i, ""],
  [/ : c'est quoi et .+$/, " : c'est quoi ?"],
  [/ (?:pour (?:débuter )?)?en 2026(?=$| :| \(| \?)/, ""],
  [/ \((?:guide )?2026\)$/, ""],
  [/(?: :)? guide 2026$/, ""],
  [/^(?:Idées de )?SaaS pour (.+?) : (\d+) (?:idées|logiciels) qui règlent de vrais problèmes$/, "$2 idées de SaaS pour $1, avec prix"],
  [/ sans coder(?: avec l'IA)?(?:,| :)(?: avec l'IA(?:,| :))?(?: le)?(?: guide)?(?: (?:étape par étape|pas à pas))?$/, " sans coder : étapes et prix"],
];

/** Applied one after the other, only while the title is too long. */
const TRIMS: [RegExp, string][] = [
  [/,? (?:à (?:lancer|tester|essayer|commencer)|pour commencer|pour démarrer|que tu peux lancer)?(?: dès)? (?:ce soir|cette semaine|aujourd'hui)$/, ""],
  [/ pour (?:gagner )?(?:tes|ses) premiers euros(?: en ligne)?$/, ""],
  [/ qui (?:marchent vraiment|règlent de vrais problèmes)$/, ""],
  [/(?: : le guide)? pour (?:les )?débutants?$/, ""],
  [/ pour (?:(?:ton|votre|son|un|lancer (?:ton|son)) )?SaaS$/, ""],
  [/ \([^()]*\)$/, ""],
  [/( : .*\d+ [a-zéèê]+) (?:réalistes|concrètes?|concrets|honnêtes|gratuites)$/, "$1"],
  [/, avec prix$/, ""],
  [/ : étapes et prix$/, ""],
];

/** Shortened without ever cutting a word. */
export function shortTitle(title: string) {
  let t = title.replace(/’/g, "'").trim();
  for (const [from, to] of FORMULAS) t = t.replace(from, to).trim();
  for (const [from, to] of TRIMS) {
    if (t.length <= MAX) return t;
    t = t.replace(from, to).trim();
  }
  if (t.length <= MAX) return t;
  // Still too long: drops the last clauses of the part after " : " or " ? ".
  const mark = t.search(/ [:?] /);
  if (mark < 0) return t;
  const start = mark + 3;
  const head = t[mark + 1] === "?" ? t.slice(0, mark + 2) : t.slice(0, mark);
  let tail = t.slice(start);
  while (start + tail.length > MAX) {
    const at = Math.max(...[", ", " et ", " pour ", " sans ", " dès ", " (", " avant ", " quand "].map((s) => tail.lastIndexOf(s)));
    if (at <= 0) return head.length >= 20 ? head : t;
    tail = tail.slice(0, at);
  }
  // "étapes, options" → "étapes et options"
  const comma = tail.lastIndexOf(", ");
  if (comma > 0 && !tail.includes(" et ")) tail = `${tail.slice(0, comma)} et ${tail.slice(comma + 2)}`;
  return `${t.slice(0, start)}${tail}`;
}
