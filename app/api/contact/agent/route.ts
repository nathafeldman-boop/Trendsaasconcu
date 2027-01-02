import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { answerContact } from "@/lib/contact/agent";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Every 5 minutes (pg_cron): the messages the assistant couldn't answer on
 * the spot. Public like the other scheduled routes, and harmless: each message
 * is taken once, and nothing about them is returned.
 */
export async function GET() {
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  // A minute old at least: the visitor's own request is still answering.
  const { data, error } = await admin
    .from("contact_messages")
    .select("id, user_id")
    .is("handled_at", null)
    .is("replied_at", null)
    .is("needs_team", null)
    .lt("agent_tries", 3)
    .lt("created_at", new Date(Date.now() - 60_000).toISOString())
    .gt("created_at", new Date(Date.now() - 7 * 86_400_000).toISOString())
    .order("created_at", { ascending: true })
    .limit(30);
  if (error) {
    console.error("contact agent list:", error.message);
    return NextResponse.json({ error: "List failed" }, { status: 500 });
  }
  const senders = [...new Map((data ?? []).map((m) => [m.user_id ?? m.id, m.id as string])).values()].slice(0, 5);
  const answers = await Promise.all(senders.map((id) => answerContact(admin, id, false).catch((e: Error) => (console.error("contact agent:", e.message), null))));
  return NextResponse.json({ waiting: senders.length, answered: answers.filter(Boolean).length });
}
