import "server-only";
import { createHmac } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { logEvent } from "@/lib/analytics/server";
import { HOSTING_DOMAIN, problemWith, validPath, type SiteFile } from "@/lib/hosting/files";
import type { HostedSite } from "@/lib/hosting/types";
import { parseIdea } from "@/lib/launch/repo-files";
import { refreshSite } from "@/lib/site/server";

type Admin = NonNullable<ReturnType<typeof createAdminClient>>;
type Row = { id: string; slug: string; published_at: string | null; suspended_at: string | null };

const COLUMNS = "id, slug, published_at, suspended_at";
const TICKET_MS = 15 * 60 * 1000;
const RESERVED = new Set(["envoi", "www", "api", "app", "admin", "mail", "blog", "aide", "support", "compte", "connexion", "login", "paiement", "saasfounder", "stripe", "paypal"]);
const secret = () => process.env.HOSTING_SECRET ?? "";

export const hostingReady = () => Boolean(HOSTING_DOMAIN && secret());
export const hostedUrl = (slug: string) => `https://${slug}.${HOSTING_DOMAIN}`;
const toSite = (r: Row): HostedSite => ({ id: r.id, slug: r.slug, url: hostedUrl(r.slug), publishedAt: r.published_at, suspended: Boolean(r.suspended_at) });

/** A member-facing sentence, shown as is. */
export class HostingProblem extends Error {}

function sign(claims: Record<string, unknown>) {
  const body = Buffer.from(JSON.stringify({ ...claims, e: Date.now() + TICKET_MS })).toString("base64url");
  return `${body}.${createHmac("sha256", secret()).update(body).digest("base64url")}`;
}

async function order(claims: Record<string, unknown>) {
  const res = await fetch(`https://envoi.${HOSTING_DOMAIN}/`, { method: "POST", headers: { authorization: `Bearer ${sign(claims)}` }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`hosting ${String(claims.a)}: ${res.status} ${(await res.text()).slice(0, 200)}`);
}

export function cleanSlug(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32).replace(/-+$/, "");
}

const projectOf = async (admin: Admin, userId: string) => ((await admin.from("second_projects").select("current").eq("user_id", userId).maybeSingle()).data?.current === 2 ? 2 : 1);

export async function loadHosted(admin: Admin, userId: string): Promise<HostedSite | null> {
  const { data, error } = await admin.from("hosted_sites").select(COLUMNS).eq("user_id", userId).eq("project", await projectOf(admin, userId)).maybeSingle();
  if (error) throw new Error(`hosted_sites: ${error.message}`);
  return data ? toSite(data as Row) : null;
}

/** The member's address for the open project, named after their idea the first time. */
async function ensureHosted(admin: Admin, userId: string): Promise<HostedSite> {
  const existing = await loadHosted(admin, userId);
  if (existing) return existing;
  const [{ data: builder }, project] = await Promise.all([admin.from("builder_progress").select("idea_text").eq("user_id", userId).maybeSingle(), projectOf(admin, userId)]);
  const base = cleanSlug(builder?.idea_text ? parseIdea(builder.idea_text).title : "") || "mon-saas";
  for (let i = 0; i < 6; i++) {
    const slug = i === 0 && base.length > 2 && !RESERVED.has(base) && base !== "mon-saas" ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await admin.from("hosted_sites").insert({ user_id: userId, project, slug }).select(COLUMNS).single();
    if (data) return toSite(data as Row);
    if (error && error.code !== "23505") throw new Error(`hosted_sites: ${error.message}`);
    const raced = await loadHosted(admin, userId);
    if (raced) return raced;
  }
  throw new Error("hosted_sites: no free slug");
}

/** Checks the list and signs each file: the browser then sends them straight to the host. */
export async function prepareUpload(admin: Admin, userId: string, files: SiteFile[]) {
  const problem = files.some((f) => !validPath(f.path)) ? "Un des fichiers ne fait pas partie d'un site." : new Set(files.map((f) => f.path)).size !== files.length ? "Deux fichiers ont le même nom." : problemWith(files);
  if (problem) throw new HostingProblem(problem);
  const site = await ensureHosted(admin, userId);
  if (site.suspended) throw new HostingProblem("Ton site est suspendu. Écris-nous pour comprendre pourquoi.");
  const version = Date.now().toString(36).padStart(9, "0");
  const ticket = sign({ a: "ready", id: site.id, v: version, n: files.length, z: files.reduce((sum, f) => sum + f.size, 0) });
  return { url: `https://envoi.${HOSTING_DOMAIN}/`, ticket, uploads: files.map((f) => ({ path: f.path, token: sign({ a: "put", id: site.id, v: version, p: f.path, z: f.size }) })) };
}

/** Puts the uploaded version online, then reads the page like a visitor. */
export async function publishUpload(admin: Admin, userId: string, ticket: string, from: string) {
  const [body, mac] = ticket.split(".");
  const expected = createHmac("sha256", secret()).update(body ?? "").digest("base64url");
  const site = await loadHosted(admin, userId);
  let claims: { a?: string; id?: string; v?: string; n?: number; z?: number; e?: number } = {};
  if (mac === expected) claims = JSON.parse(Buffer.from(body, "base64url").toString());
  if (!site || claims.a !== "ready" || claims.id !== site.id || !(Number(claims.e) > Date.now())) throw new HostingProblem("L'envoi a expiré. Recommence.");
  if (site.suspended) throw new HostingProblem("Ton site est suspendu. Écris-nous pour comprendre pourquoi.");
  await order({ a: "publish", id: site.id, s: site.slug, v: claims.v, n: claims.n });

  const now = new Date().toISOString();
  const { error } = await admin.from("hosted_sites").update({ version: claims.v, files: claims.n, bytes: claims.z, published_at: now }).eq("id", site.id);
  if (error) console.error("hosted_sites:", error.message);
  const { data: builder } = await admin.from("builder_progress").select("checklist").eq("user_id", userId).maybeSingle();
  if (builder && !(builder.checklist as Record<string, boolean> | null)?.deploy) await admin.from("builder_progress").update({ checklist: { ...(builder.checklist as object | null), deploy: true } }).eq("user_id", userId);
  await logEvent({ name: "site_published", user_id: userId, props: { host: new URL(site.url).hostname, files: claims.n ?? 0, from, first: !site.publishedAt } });
  return { hosted: { ...site, publishedAt: now }, site: await refreshSite(admin, userId, site.url).catch(() => null) };
}

/** Same road for files we hold as text: what the member's own AI sends. */
export async function publishTexts(admin: Admin, userId: string, files: { path: string; text: string }[], from: string) {
  const bodies = new Map(files.map((f) => [f.path, Buffer.from(f.text, "utf8")]));
  const { url, ticket, uploads } = await prepareUpload(admin, userId, files.map((f) => ({ path: f.path, size: bodies.get(f.path)!.length })));
  const sent = await Promise.all(uploads.map((u) => fetch(url, { method: "PUT", headers: { authorization: `Bearer ${u.token}` }, body: new Uint8Array(bodies.get(u.path)!), signal: AbortSignal.timeout(20_000) })));
  const refused = sent.find((r) => !r.ok);
  if (refused) throw new Error(`hosting put: ${refused.status}`);
  return publishUpload(admin, userId, ticket, from);
}

export async function renameHosted(admin: Admin, userId: string, wanted: string): Promise<HostedSite> {
  const site = await loadHosted(admin, userId);
  const slug = cleanSlug(wanted);
  if (!site) throw new HostingProblem("Mets d'abord ton site en ligne.");
  if (slug.length < 3 || RESERVED.has(slug)) throw new HostingProblem("Choisis un autre nom : au moins 3 lettres ou chiffres.");
  if (slug === site.slug) return site;
  const { error } = await admin.from("hosted_sites").update({ slug }).eq("id", site.id);
  if (error) throw error.code === "23505" ? new HostingProblem("Ce nom est déjà pris. Essaie-en un autre.") : new Error(error.message);
  if (site.publishedAt) {
    try {
      await order({ a: "rename", s: site.slug, to: slug });
    } catch (e) {
      await admin.from("hosted_sites").update({ slug: site.slug }).eq("id", site.id);
      throw e;
    }
    await refreshSite(admin, userId, hostedUrl(slug)).catch(() => null);
  }
  return { ...site, slug, url: hostedUrl(slug) };
}

/** Takes a site down, or back up (admin only). */
export async function suspendHosted(admin: Admin, id: string, off: boolean) {
  const { data } = await admin.from("hosted_sites").select("slug, published_at").eq("id", id).maybeSingle();
  if (!data) throw new HostingProblem("Site introuvable.");
  if (data.published_at) await order({ a: "off", s: data.slug, off });
  const { error } = await admin.from("hosted_sites").update({ suspended_at: off ? new Date().toISOString() : null }).eq("id", id);
  if (error) throw new Error(error.message);
}
