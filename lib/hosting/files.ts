// What a hosted site may contain, and how to find it in what a member drops.
// Shared by the browser (before sending) and the server (before signing).

export const HOSTING_DOMAIN = process.env.NEXT_PUBLIC_HOSTING_DOMAIN ?? "";
export const MAX_FILES = 800;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 30 * 1024 * 1024;
const KINDS = /\.(html|css|m?js|json|map|webmanifest|txt|md|xml|svg|png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|mp4|webm|mp3|pdf|wasm)$/i;

export type SiteFile = { path: string; size: number };

/** A plain relative path to a kind of file a site is made of. */
export function validPath(path: string) {
  return path.length <= 300 && KINDS.test(path) && !/[\\\u0000-\u001f?#%]/.test(path) && path.split("/").every((part) => part !== "" && !part.startsWith("."));
}

/** Null when the list can be published, else what to tell the member. */
export function problemWith(files: SiteFile[]): string | null {
  if (!files.some((f) => f.path === "index.html")) return "Il manque la page d'accueil : un fichier nommé index.html.";
  if (files.length > MAX_FILES) return `Ton site a trop de fichiers (${files.length}, ${MAX_FILES} au maximum).`;
  const heavy = files.find((f) => f.size > MAX_FILE_BYTES);
  if (heavy) return `${heavy.path} est trop lourd : 10 Mo au maximum par fichier.`;
  if (files.reduce((sum, f) => sum + f.size, 0) > MAX_TOTAL_BYTES) return "Ton site est trop lourd : 30 Mo au maximum.";
  return null;
}

/**
 * The finished site inside a dropped folder or zip. A project's source code
 * also has an index.html, but it can't run as is: only its built folder can.
 */
export function findSite<T extends { path: string }>(all: T[]): { files: T[] } | { problem: string } {
  const files = all.filter((f) => !/(^|\/)(node_modules|__MACOSX|\.git)\//.test(f.path));
  const pages = files.filter((f) => /\.html?$/i.test(f.path));
  if (files.length === 1 && pages.length === 1) return { files: [{ ...files[0], path: "index.html" }] };
  const roots = pages.filter((f) => /(^|\/)index\.html$/.test(f.path)).map((f) => f.path.slice(0, -"index.html".length));
  const projects = files.filter((f) => /(^|\/)package\.json$/.test(f.path)).map((f) => f.path.slice(0, -"package.json".length));
  const output = (root: string) => /(^|\/)(dist|out|build)\/$/.test(root);
  const built = roots.filter((r) => output(r) || !projects.some((p) => r.startsWith(p))).sort((a, b) => Number(output(b)) - Number(output(a)) || a.split("/").length - b.split("/").length)[0];
  if (built === undefined) {
    return {
      problem: projects.length
        ? "C'est le code de ton projet, pas le site terminé. Copie la demande juste en dessous, donne-la à ton outil, puis reviens avec le fichier qu'il te donne."
        : "On ne trouve pas ta page d'accueil : il faut un fichier nommé index.html.",
    };
  }
  return { files: files.filter((f) => f.path.startsWith(built)).map((f) => ({ ...f, path: f.path.slice(built.length) })).filter((f) => validPath(f.path)) };
}

/** A secret key left in the code: online, anyone could read and use it. */
export function leakedKey(text: string) {
  return /\b(sk|rk)_live_[A-Za-z0-9]{16,}|\bsk_test_[A-Za-z0-9]{16,}|\bwhsec_[A-Za-z0-9]{16,}|\bsb_secret_[A-Za-z0-9_-]{16,}|\bsk-(ant|proj)-[A-Za-z0-9_-]{16,}|\bre_[A-Za-z0-9]{6,}_[A-Za-z0-9]{16,}/.test(text);
}
export const LEAK_MESSAGE = "On a trouvé une clé secrète dans ton site. En ligne, n'importe qui pourrait la voler. Demande à ton outil de l'enlever et de la ranger dans les secrets Supabase, puis recommence.";

/** What to ask the coding tool for a site we can host. */
export const EXPORT_PROMPT = `Prépare mon site pour l'hébergement SaaSFounder, qui sert des fichiers (pas de serveur Node).
1. Le site doit marcher entièrement dans le navigateur. Avec Next.js, utilise output: "export" ; avec Vite, le build normal suffit.
2. Tout ce qui a besoin d'une clé secrète (Stripe, e-mails, IA) va dans des Edge Functions Supabase, avec les clés dans les secrets Supabase. Aucune clé secrète dans le site.
3. Lance le build et corrige les erreurs.
4. Mets le contenu du dossier terminé (dist ou out) dans un seul fichier site.zip, avec index.html à la racine, et donne-moi ce fichier à télécharger.
Je débute : explique-moi simplement où le trouver.`;
