import { createAdminClient } from "@/lib/supabase/admin";

/** Short-lived links to private videos in the "viral-formats" bucket. */
export async function signedVideoUrls(paths: string[], expiresIn = 60 * 60 * 3) {
  const admin = createAdminClient();
  const out = new Map<string, string>();
  if (!admin || paths.length === 0) return out;
  const { data } = await admin.storage.from("viral-formats").createSignedUrls(paths, expiresIn);
  for (const row of data ?? []) if (row.path && row.signedUrl) out.set(row.path, row.signedUrl);
  return out;
}
