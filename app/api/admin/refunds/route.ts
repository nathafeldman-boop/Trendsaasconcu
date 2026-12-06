import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/creators/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";

// Marks a guarantee request as refunded (after refunding it in Stripe) or refused.
export async function POST(request: Request) {
  if (!(await isAdminRequest())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const admin = createAdminClient();
  const body = await request.json().catch(() => null);
  if (!admin || typeof body?.id !== "string" || !["refunded", "refused", "pending"].includes(body?.status)) {
    return NextResponse.json({ error: "Invalid" }, { status: 400 });
  }
  const note = typeof body.note === "string" ? body.note.slice(0, 300) : null;
  const { error } = await admin
    .from("refund_requests")
    .update({ status: body.status, note, decided_at: body.status === "pending" ? null : new Date().toISOString() })
    .eq("id", body.id);
  return NextResponse.json({ ok: !error });
}
