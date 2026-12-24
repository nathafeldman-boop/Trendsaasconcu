import { createSign } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

// Reads Google Search Console with the service account that owns the
// saasfounder.eu property (GOOGLE_INDEXING_KEY, or the private app_secrets
// table). The only thing it writes is a sitemap submission.

type ServiceAccount = { client_email: string; private_key: string; token_uri?: string };

const API = "https://www.googleapis.com/webmasters/v3";
const INSPECT = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect";

async function serviceAccount(): Promise<ServiceAccount | null> {
  let raw = process.env.GOOGLE_INDEXING_KEY ?? null;
  if (!raw) {
    const { data } = (await createAdminClient()?.from("app_secrets").select("value").eq("name", "google_indexing_key").maybeSingle()) ?? { data: null };
    raw = (data?.value as string | undefined) ?? null;
  }
  if (!raw) return null;
  try {
    const key = JSON.parse(raw) as ServiceAccount;
    return key.client_email && key.private_key ? key : null;
  } catch {
    return null;
  }
}

const b64url = (value: string | Buffer) => Buffer.from(value).toString("base64url");

/** null when no key is set. */
export async function searchConsoleToken(): Promise<string | null> {
  const key = await serviceAccount();
  if (!key) return null;
  const now = Math.floor(Date.now() / 1000);
  const tokenUri = key.token_uri ?? "https://oauth2.googleapis.com/token";
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({ iss: key.client_email, scope: "https://www.googleapis.com/auth/webmasters", aud: tokenUri, iat: now, exp: now + 3600 })
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${head}.${claims}`);
  const res = await fetch(tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${head}.${claims}.${b64url(signer.sign(key.private_key))}`,
    }),
  });
  if (!res.ok) throw new Error(`Google token refused (${res.status})`);
  return ((await res.json()) as { access_token: string }).access_token;
}

async function call<T>(token: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const error = (await res.json().catch(() => null)) as { error?: { status?: string } } | null;
    throw new Error(`Search Console ${res.status} ${error?.error?.status ?? ""}`.trim());
  }
  return (await res.json()) as T;
}

export async function listSites(token: string) {
  const { siteEntry = [] } = await call<{ siteEntry?: { siteUrl: string; permissionLevel: string }[] }>(token, `${API}/sites`);
  return siteEntry;
}

export function sitemaps(token: string, site: string) {
  return call<{ sitemap?: { path: string }[] }>(token, `${API}/sites/${encodeURIComponent(site)}/sitemaps`);
}

/** Google answers with an empty body. */
export async function submitSitemap(token: string, site: string, sitemap: string) {
  const res = await fetch(`${API}/sites/${encodeURIComponent(site)}/sitemaps/${encodeURIComponent(sitemap)}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Search Console ${res.status} on sitemap submission`);
}

/** Clicks, impressions and position, with Google's fresh (not final) days. */
export function searchAnalytics(token: string, site: string, dimensions: string[], days: number, filter?: { dimension: "query" | "page"; operator: "contains" | "equals"; expression: string }) {
  const day = (offset: number) => new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10);
  return call<unknown>(token, `${API}/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    startDate: day(days),
    endDate: day(0),
    dimensions,
    rowLimit: 1000,
    dataState: "all",
    ...(filter ? { dimensionFilterGroups: [{ filters: [filter] }] } : {}),
  });
}

export function inspectUrl(token: string, site: string, url: string) {
  return call<unknown>(token, INSPECT, { inspectionUrl: url, siteUrl: site, languageCode: "fr-FR" });
}
