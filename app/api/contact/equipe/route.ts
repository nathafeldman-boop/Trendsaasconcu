import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/** « Ça ne m'aide pas »: the message ({ id }) goes back to the team. Refunds keep their own page. */
export async function POST(request: Request) {
  const id = (await request.json().catch(() => null))?.id;
  const admin = createAdminClient();
  if (!admin || typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const { error } = await admin
    .from("contact_messages")
    .update({ needs_team: "La réponse de l'assistant n'a pas suffi.", handled_at: null })
    .eq("id", id)
    .is("needs_team", null)
    .not("replied_at", "is", null)
    .neq("reply->>category", "remboursement");
  if (error) console.error("contact team:", error.message);
  return NextResponse.json({ ok: !error }, { status: error ? 500 : 200 });
}
