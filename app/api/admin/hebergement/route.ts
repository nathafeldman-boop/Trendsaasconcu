import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/creators/admin-guard";
import { HostingProblem, suspendHosted } from "@/lib/hosting/server";
import { createAdminClient } from "@/lib/supabase/admin";

/** Takes a hosted site down or back up ({ id, off }). */
export async function POST(request: Request) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const admin = createAdminClient();
  const body = await request.json().catch(() => null);
  if (!admin || typeof body?.id !== "string" || typeof body.off !== "boolean") return NextResponse.json({ message: "Demande invalide" }, { status: 400 });
  try {
    await suspendHosted(admin, body.id, body.off);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("hosting admin:", error instanceof Error ? error.message : error);
    return NextResponse.json({ message: error instanceof HostingProblem ? error.message : "Ça n'a pas marché" }, { status: 502 });
  }
}
