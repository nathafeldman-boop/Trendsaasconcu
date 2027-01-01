import "server-only";
import { NextResponse } from "next/server";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";

/** A signed-in member with access, for the routes every plan can use. */
export async function memberSession() {
  const { supabase, user } = await getAuth();
  const admin = createAdminClient();
  if (!supabase || !admin) return { response: NextResponse.json({ error: "Not configured" }, { status: 503 }) };
  if (!user) return { response: NextResponse.json({ error: "Not authenticated" }, { status: 401 }) };
  const { data } = await supabase.from("profiles").select("has_access, is_admin").eq("id", user.id).single();
  if (!data?.has_access && !data?.is_admin) return { response: NextResponse.json({ error: "no_access" }, { status: 403 }) };
  return { session: { userId: user.id, admin } };
}
