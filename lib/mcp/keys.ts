import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { decrypt, encrypt } from "@/lib/connections/crypto";

type Admin = NonNullable<ReturnType<typeof createAdminClient>>;

export const MCP_DAILY_CALLS = 300;
const ORIGIN = "https://www.saasfounder.eu";

export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");
const address = (key: string) => `${ORIGIN}/api/mcp/${key}`;

export type McpAccess = { url: string; lastUsedAt: string | null };

/** The member's address, or null until they ask for one. */
export async function readMcpAccess(admin: Admin, userId: string): Promise<McpAccess | null> {
  const { data } = await admin.from("mcp_keys").select("secret, last_used_at").eq("user_id", userId).maybeSingle();
  const key = decrypt(data?.secret);
  return data && key ? { url: address(key), lastUsedAt: data.last_used_at } : null;
}

/** A new address; the previous one stops working at once. */
export async function newMcpAccess(admin: Admin, userId: string): Promise<McpAccess> {
  const key = `sfm_${randomBytes(24).toString("base64url")}`;
  const { error } = await admin
    .from("mcp_keys")
    .upsert({ user_id: userId, hash: hashKey(key), secret: encrypt(key), created_at: new Date().toISOString(), last_used_at: null, day: null, calls: 0 });
  if (error) throw new Error(`mcp_keys: ${error.message}`);
  return { url: address(key), lastUsedAt: null };
}
