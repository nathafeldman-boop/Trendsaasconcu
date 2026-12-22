import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/send";
import { SITE_URL } from "@/lib/site";

// Messages from the "Contacte-nous" bubble: saved for the admin dashboard
// and forwarded to the team's inbox. The inbox address stays on the server
// (CONTACT_FORWARD_TO), visitors never see it.

const FORWARD_TO = process.env.CONTACT_FORWARD_TO?.trim() || "saasfounderpro@gmail.com";

const Body = z.object({
  context: z.enum(["onboarding", "member"]),
  topic: z.string().trim().min(2).max(120),
  message: z.string().max(2000).optional().default(""),
  email: z.string().trim().max(200).optional().default(""),
  page: z.string().max(200).optional().default(""),
});

// Per server instance, enough to stop a script from flooding the inbox.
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

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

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
  const { data: saved } = admin
    ? await admin
        .from("contact_messages")
        .insert({ context, topic, message: message.trim() || null, email: validEmail || null, user_id: user?.id ?? null, page: page || null })
        .select("id")
        .single()
    : { data: null };

  const where = context === "onboarding" ? "Onboarding (pas encore client)" : "Espace membre (client)";
  const lines = [
    `Sujet : ${topic}`,
    `Depuis : ${where}${page ? ` · ${page}` : ""}`,
    `Email : ${validEmail || "non renseigné"}`,
    "",
    message.trim() || "(pas de message, juste le sujet)",
    "",
    `Tous les messages : ${SITE_URL}/admin/messages`,
  ];
  await sendEmail({
    to: FORWARD_TO,
    subject: `[Contact SaaSFounder] ${topic}`,
    text: lines.join("\n"),
    html: `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5">${lines.map((l) => (l ? esc(l) : "<br>")).join("<br>")}</div>`,
    // "Répondre" in the inbox writes straight back to the visitor.
    ...(validEmail ? { replyTo: validEmail } : {}),
    idempotencyKey: `contact-${saved?.id ?? `${Date.now()}-${Math.random()}`}`,
  });

  return NextResponse.json({ ok: true });
}
