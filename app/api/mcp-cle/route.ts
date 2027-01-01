import { NextResponse } from "next/server";
import { memberSession } from "@/lib/site/session";
import { newMcpAccess, readMcpAccess } from "@/lib/mcp/keys";
import { logEvent } from "@/lib/analytics/server";

/** Creates the member's MCP address, or replaces it ({ replace: true }). */
export async function POST(request: Request) {
  const opened = await memberSession();
  if ("response" in opened) return opened.response;
  const { userId, admin } = opened.session;
  const replace = (await request.json().catch(() => null))?.replace === true;
  try {
    const current = replace ? null : await readMcpAccess(admin, userId);
    if (current) return NextResponse.json({ access: current });
    const access = await newMcpAccess(admin, userId);
    await logEvent({ name: "mcp_key_created", user_id: userId, props: { replace } });
    return NextResponse.json({ access });
  } catch (error) {
    console.error("mcp key:", error instanceof Error ? error.message : error);
    return NextResponse.json({ message: "Impossible de créer ton lien. Réessaie dans un instant." }, { status: 500 });
  }
}

/** The address stops working. */
export async function DELETE() {
  const opened = await memberSession();
  if ("response" in opened) return opened.response;
  const { error } = await opened.session.admin.from("mcp_keys").delete().eq("user_id", opened.session.userId);
  return NextResponse.json({ ok: !error }, { status: error ? 500 : 200 });
}
