// The Cloudflare Worker behind members' sites: <slug>.<DOMAIN>, files in R2.
//   s/<slug>.json          who this address is: { id, v, files, off } or { to }
//   f/<id>/<version>/<path> the files, written once, never changed
// Writing needs a signature made by our server (HOSTING_SECRET): one per file,
// for that exact path and size, so a browser can upload without any key.

const TYPES = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8", mjs: "text/javascript; charset=utf-8",
  json: "application/json; charset=utf-8", map: "application/json; charset=utf-8", webmanifest: "application/manifest+json", txt: "text/plain; charset=utf-8", md: "text/plain; charset=utf-8", xml: "application/xml; charset=utf-8",
  svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", avif: "image/avif", ico: "image/x-icon",
  woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf", mp4: "video/mp4", webm: "video/webm", mp3: "audio/mpeg", pdf: "application/pdf", wasm: "application/wasm",
};
const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "PUT, OPTIONS", "access-control-allow-headers": "authorization, content-type", "access-control-max-age": "86400" };
const answer = (status, body, headers = {}) => Response.json(body, { status, headers: { "cache-control": "no-store", ...CORS, ...headers } });
const bytes = (text) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** What our server signed, or null. */
async function signed(request, env) {
  const [body, mac] = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "").split(".");
  if (!body || !mac || !env.HOSTING_SECRET) return null;
  try {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.HOSTING_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("HMAC", key, bytes(mac), new TextEncoder().encode(body)))) return null;
    const claims = JSON.parse(new TextDecoder().decode(bytes(body)));
    return claims.e > Date.now() ? claims : null;
  } catch {
    return null;
  }
}

async function list(env, prefix) {
  const found = [];
  let cursor;
  do {
    const page = await env.SITES.list({ prefix, cursor, limit: 1000 });
    found.push(...page.objects);
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return found;
}

async function manage(request, env, ctx) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const c = await signed(request, env);
  if (!c) return answer(401, { error: "signature" });

  if (c.a === "put" && request.method === "PUT") {
    if (Number(request.headers.get("content-length") ?? 0) > c.z) return answer(413, { error: "size" });
    const file = await request.arrayBuffer();
    if (file.byteLength !== c.z) return answer(413, { error: "size" });
    await env.SITES.put(`f/${c.id}/${c.v}/${c.p}`, file);
    return answer(200, { ok: true });
  }
  if (request.method !== "POST") return answer(405, { error: "method" });

  if (c.a === "publish") {
    const prefix = `f/${c.id}/${c.v}/`;
    const files = (await list(env, prefix)).map((o) => o.key.slice(prefix.length));
    if (files.length !== c.n || !files.includes("index.html")) return answer(409, { error: "incomplete", found: files.length });
    await env.SITES.put(`s/${c.s}.json`, JSON.stringify({ id: c.id, v: c.v, files }));
    // Keeps the version before, for pages still open in someone's browser.
    ctx.waitUntil(
      list(env, `f/${c.id}/`).then(async (all) => {
        const old = [...new Set(all.map((o) => o.key.split("/")[2]))].sort().reverse().filter((v) => v < c.v).slice(1);
        const gone = all.filter((o) => old.includes(o.key.split("/")[2])).map((o) => o.key);
        for (let i = 0; i < gone.length; i += 1000) await env.SITES.delete(gone.slice(i, i + 1000));
      })
    );
    return answer(200, { ok: true });
  }
  if (c.a === "rename") {
    const now = await env.SITES.get(`s/${c.s}.json`);
    if (!now) return answer(404, { error: "unknown" });
    await env.SITES.put(`s/${c.to}.json`, await now.text());
    await env.SITES.put(`s/${c.s}.json`, JSON.stringify({ to: c.to }));
    return answer(200, { ok: true });
  }
  if (c.a === "off") {
    const now = await (await env.SITES.get(`s/${c.s}.json`))?.json();
    if (!now) return answer(404, { error: "unknown" });
    await env.SITES.put(`s/${c.s}.json`, JSON.stringify({ ...now, off: c.off }));
    return answer(200, { ok: true });
  }
  return answer(400, { error: "action" });
}

const page = (status, title, text) =>
  new Response(
    `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#191919;color:#fff;font-family:system-ui,sans-serif;text-align:center;padding:24px;box-sizing:border-box"><main><h1 style="font-size:28px;margin:0 0 10px">${title}</h1><p style="color:#a1a1aa;line-height:1.5;margin:0">${text}</p></main>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } }
  );

/** The file a path means: itself, its .html, its folder, or the app's single page. */
function resolve(path, files) {
  const clean = path.replace(/^\/+|\/+$/g, "");
  const has = new Set(files);
  for (const name of clean ? [clean, `${clean}.html`, `${clean}/index.html`] : ["index.html"]) if (has.has(name)) return [name, 200];
  if (/\.[a-z0-9]{2,5}$/i.test(clean)) return has.has("404.html") ? ["404.html", 404] : [null, 404];
  // A page made only in the browser (Lovable, Vite): index.html handles every address.
  return has.has("404.html") ? ["404.html", 404] : ["index.html", 200];
}

async function serve(request, env, slug) {
  if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
  const url = new URL(request.url);
  const site = await (await env.SITES.get(`s/${slug}.json`))?.json();
  if (!site) return page(404, "Aucun site ici", "Cette adresse n'existe pas encore.");
  if (site.to) return Response.redirect(`https://${site.to}.${env.DOMAIN}${url.pathname}${url.search}`, 301);
  if (site.off) return page(451, "Site suspendu", "Ce site n'est plus disponible.");

  let path;
  try {
    path = decodeURIComponent(url.pathname);
  } catch {
    return page(400, "Adresse invalide", "Vérifie le lien.");
  }
  const [name, status] = resolve(path, site.files);
  if (!name) return page(404, "Page introuvable", "Vérifie le lien.");
  const object = await env.SITES.get(`f/${site.id}/${site.v}/${name}`, { range: status === 200 ? request.headers : undefined, onlyIf: status === 200 ? request.headers : undefined });
  if (!object) return page(404, "Page introuvable", "Vérifie le lien.");

  const headers = new Headers({
    "content-type": TYPES[name.split(".").pop().toLowerCase()] ?? "application/octet-stream",
    etag: object.httpEtag,
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
    "accept-ranges": "bytes",
    // Build files with a fingerprint in their name never change; the rest is checked each time.
    "cache-control": /^(assets|_next\/static)\/.*[-._](?=[\w-]*\d)(?=[\w-]*[A-Za-z])[\w-]{8,}\.\w+$/.test(name) ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate",
  });
  if (!("body" in object)) return new Response(null, { status: 304, headers });
  const part = status === 200 && request.headers.has("range") && object.range && "offset" in object.range ? object.range : null;
  if (part) {
    const length = part.length ?? object.size - part.offset;
    headers.set("content-range", `bytes ${part.offset}-${part.offset + length - 1}/${object.size}`);
  }
  return new Response(request.method === "HEAD" ? null : object.body, { status: part ? 206 : status, headers });
}

export default {
  async fetch(request, env, ctx) {
    const { hostname, pathname } = new URL(request.url);
    const slug = hostname === env.DOMAIN ? "" : hostname.slice(0, -env.DOMAIN.length - 1);
    if (slug === "envoi" && pathname === "/") return manage(request, env, ctx);
    if (!slug || slug === "www" || slug === "envoi") return Response.redirect("https://www.saasfounder.eu/", 302);
    if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(slug)) return page(404, "Aucun site ici", "Cette adresse n'existe pas encore.");
    return serve(request, env, slug);
  },
};
