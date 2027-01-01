import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashKey, MCP_DAILY_CALLS } from "@/lib/mcp/keys";
import { buildMcpServer } from "@/lib/mcp/server";

// The SaaSFounder MCP server: the member's own AI calls it at their personal
// address. Stateless, one request = one answer, nothing left running.
export const maxDuration = 30;

const refuse = (status: number, message: string) =>
  Response.json({ jsonrpc: "2.0", id: null, error: { code: -32000, message } }, { status, headers: { "cache-control": "no-store" } });

export async function POST(request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!/^sfm_[\w-]{32}$/.test(key)) return refuse(404, "Lien inconnu.");
  if (Number(request.headers.get("content-length") ?? 0) > 200_000) return refuse(413, "Demande trop longue.");
  const admin = createAdminClient();
  if (!admin) return refuse(503, "Indisponible.");

  const hash = hashKey(key);
  const { data: userId, error } = await admin.rpc("mcp_use", { p_hash: hash, p_limit: MCP_DAILY_CALLS });
  if (error) return refuse(503, "Indisponible, réessaie dans un instant.");
  if (!userId) {
    const { data: known } = await admin.from("mcp_keys").select("user_id").eq("hash", hash).maybeSingle();
    return known ? refuse(429, "Limite du jour atteinte, reviens demain.") : refuse(404, "Ce lien a été remplacé ou supprimé. Reprends-le sur saasfounder.eu/espace/connecteur");
  }
  const { data: profile } = await admin.from("profiles").select("first_name, plan, has_access, is_admin").eq("id", userId).single();
  if (!profile?.has_access && !profile?.is_admin) return refuse(403, "L'abonnement SaaSFounder n'est plus actif.");

  const server = buildMcpServer(admin, { id: userId, firstName: profile.first_name, plan: profile.plan, admin: Boolean(profile.is_admin) });
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  return transport.handleRequest(request);
}

// No stream to open and no session to close.
const notAllowed = () => new Response(null, { status: 405, headers: { allow: "POST" } });
export { notAllowed as GET, notAllowed as DELETE };
