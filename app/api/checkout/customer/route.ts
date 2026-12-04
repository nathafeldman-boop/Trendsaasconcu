import { NextResponse } from "next/server";
import { getAuth } from "@/lib/supabase/auth";
import { createStripeClient } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { ensureStripeCustomer } from "@/lib/stripe/customer";

// Called when the "Dernière étape" screen opens: the member becomes a Stripe
// customer right away, even if they stop there without paying.
export async function POST() {
  const { supabase, user } = await getAuth();
  if (!supabase || !user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const stripe = createStripeClient();
  if (!stripe) return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  const { data: profile } = await supabase.from("profiles").select("stripe_customer_id, first_name").eq("id", user.id).single();
  const customer = await ensureStripeCustomer(stripe, createAdminClient(), user, profile);
  return NextResponse.json({ ok: Boolean(customer) });
}
