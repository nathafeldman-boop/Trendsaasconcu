import { NextResponse } from "next/server";
import { getAuth } from "@/lib/supabase/auth";
import { lacksFeature } from "@/lib/espace/access";
import { stripeHealth } from "@/lib/stripe/health";

export const maxDuration = 20;

/** Is something broken between the member's buy button and the money? */
export async function GET() {
  const { supabase, user } = await getAuth();
  if (!supabase || !user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (await lacksFeature(supabase, user.id, "revenue")) return NextResponse.json({ error: "plan" }, { status: 403 });
  return NextResponse.json({ health: await stripeHealth(user.id) });
}
