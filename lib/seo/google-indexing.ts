import { createSign } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

// Google Indexing API with a service account (GOOGLE_INDEXING_KEY: the
// account's JSON key, pasted as is in Vercel). The account must be an Owner
// of the saasfounder.eu property in Search Console. Google allows 200
// notifications a day per project.

type ServiceAccount = { client_email: string; private_key: string; token_uri?: string };

// The key comes from GOOGLE_INDEXING_KEY, or else from the private
// app_secrets table (service role only, no policies).
async function rawKey() {
  if (process.env.GOOGLE_INDEXING_KEY) return process.env.GOOGLE_INDEXING_KEY;
  const { data } = (await createAdminClient()?.from("app_secrets").select("value").eq("name", "google_indexing_key").maybeSingle()) ?? { data: null };
  return (data?.value as string | undefined) ?? null;
}

async function serviceAccount(): Promise<ServiceAccount | null> {
  const raw = await rawKey();
  if (!raw) return null;
  try {
    const key = JSON.parse(raw) as ServiceAccount;
    return key.client_email && key.private_key ? key : null;
  } catch {
    console.error("GOOGLE_INDEXING_KEY is not valid JSON.");
    return null;
  }
}

const b64url = (value: string | Buffer) => Buffer.from(value).toString("base64url");

async function accessToken(key: ServiceAccount) {
  const now = Math.floor(Date.now() / 1000);
  const tokenUri = key.token_uri ?? "https://oauth2.googleapis.com/token";
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({ iss: key.client_email, scope: "https://www.googleapis.com/auth/indexing", aud: tokenUri, iat: now, exp: now + 3600 })
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  const signature = b64url(signer.sign(key.private_key));
  const res = await fetch(tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${header}.${claims}.${signature}` }),
  });
  if (!res.ok) throw new Error(`Google token refused (${res.status}): ${await res.text()}`);
  return ((await res.json()) as { access_token: string }).access_token;
}

export async function indexingConfigured() {
  return (await serviceAccount()) !== null;
}

/** Tells Google each URL was updated. Returns the URLs Google accepted. */
export async function notifyGoogle(urls: string[]) {
  const key = await serviceAccount();
  if (!key || urls.length === 0) return { accepted: [] as string[], errors: [] as string[] };
  const token = await accessToken(key);
  const accepted: string[] = [];
  const errors: string[] = [];
  for (const url of urls) {
    const res = await fetch("https://indexing.googleapis.com/v3/urlNotifications:publish", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ url, type: "URL_UPDATED" }),
    });
    if (res.ok) accepted.push(url);
    else {
      errors.push(`${res.status} ${url}`);
      // Daily quota reached: stop, the rest goes tomorrow.
      if (res.status === 429) break;
    }
  }
  return { accepted, errors };
}
