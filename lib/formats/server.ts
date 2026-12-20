import { createAdminClient } from "@/lib/supabase/admin";

/** Short-lived links to private videos in the "viral-formats" bucket. */
export async function signedVideoUrls(list: (string | null | undefined)[], expiresIn = 60 * 60 * 3) {
  const paths = list.filter((p): p is string => !!p);
  const admin = createAdminClient();
  const out = new Map<string, string>();
  if (!admin || paths.length === 0) return out;
  const { data } = await admin.storage.from("viral-formats").createSignedUrls(paths, expiresIn);
  for (const row of data ?? []) if (row.path && row.signedUrl) out.set(row.path, row.signedUrl);
  return out;
}
