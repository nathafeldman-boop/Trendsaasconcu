import { NextResponse } from "next/server";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createStripeClient } from "@/lib/stripe/client";
import { healAccess } from "@/lib/stripe/heal-access";

export const dynamic = "force-dynamic";

/**
 * Has this visitor already paid? Asked before showing the plans, so a member
 * is never asked to pay again (lib/member.ts).
 */
export async function GET() {
  const { supabase, user } = await getAuth();
  if (!supabase || !user) return NextResponse.json({ member: false });
  const { data: profile } = await supabase
    .from("profiles")
    .select("has_access, is_admin, plan, stripe_customer_id")
    .eq("id", user.id)
    .single();
  if (!profile) return NextResponse.json({ member: false });
  if (profile.has_access) return NextResponse.json({ member: true, plan: profile.plan ?? null, admin: Boolean(profile.is_admin) });

  const stripe = createStripeClient();
  const admin = createAdminClient();
  if (stripe && admin && (await healAccess(stripe, admin, user.id, profile.stripe_customer_id))) {
    const { data: fresh } = await admin.from("profiles").select("plan").eq("id", user.id).single();
    return NextResponse.json({ member: true, plan: fresh?.plan ?? null, admin: Boolean(profile.is_admin) });
  }
  return NextResponse.json({ member: false, admin: Boolean(profile.is_admin) });
}
