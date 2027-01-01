import { NextResponse } from "next/server";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { logEvent } from "@/lib/analytics/server";

/** Opens the member's other project. */
export async function POST(request: Request) {
  const { supabase, user } = await getAuth();
  const admin = createAdminClient();
  if (!supabase || !admin) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const to = (await request.json().catch(() => null))?.to;
  if (to !== 1 && to !== 2) return NextResponse.json({ error: "Invalid project" }, { status: 400 });

  const { data, error } = await admin.rpc("switch_project", { p_user: user.id, p_to: to });
  if (error) {
    console.error("switch_project:", error.message);
    return NextResponse.json({ error: "switch_failed" }, { status: 500 });
  }
  if (data) await logEvent({ name: "project_switched", user_id: user.id, props: { to } });
  return NextResponse.json({ ok: Boolean(data) });
}
