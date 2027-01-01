import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";

// Messages from the "Contacte-nous" bubble: saved for the admin dashboard,
// where a number on « Messages » says how many are new. No email is sent.

const Body = z.object({
  context: z.enum(["onboarding", "member"]),
  topic: z.string().trim().min(2).max(120),
  message: z.string().max(2000).optional().default(""),
  email: z.string().trim().max(200).optional().default(""),
  page: z.string().max(200).optional().default(""),
});

// Per server instance, enough to stop a script from flooding the dashboard.
const hits = new Map<string, { n: number; reset: number }>();
function limited(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || h.reset < now) {
    hits.set(ip, { n: 1, reset: now + 10 * 60_000 });
    return false;
  }
  h.n += 1;
  return h.n > 5;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return NextResponse.json({ error: "Trop de messages, réessaie plus tard." }, { status: 429 });

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Message invalide" }, { status: 400 });
  const { context, topic, message, page } = parsed.data;

  const { user } = await getAuth();
  const email = (user?.email || parsed.data.email).trim();
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";

  const admin = createAdminClient();
  const { data: saved, error } = admin
    ? await admin
        .from("contact_messages")
        .insert({ context, topic, message: message.trim() || null, email: validEmail || null, user_id: user?.id ?? null, page: page || null })
        .select("id")
        .single()
    : { data: null, error: null };

  if (!saved) {
    console.error("Contact message not saved:", error?.message ?? "no admin client");
    return NextResponse.json({ error: "Message non enregistré" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
