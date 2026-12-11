import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// The team to-do list in /admin/todo. Row-level security only lets admins
// read and write admin_tasks, so the signed-in admin's own client is enough.
export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Not configured" }, { status: 503 });
  const body = await request.json().catch(() => null);

  if (body?.action === "toggle" && typeof body.id === "string") {
    const done = body.done === true;
    const { error } = await supabase.from("admin_tasks").update({ done, done_at: done ? new Date().toISOString() : null }).eq("id", body.id);
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true });
  }
  if (body?.action === "add" && typeof body.title === "string" && ["nathanael", "marceau", "tous"].includes(body.owner)) {
    const { data, error } = await supabase
      .from("admin_tasks")
      .insert({ owner: body.owner, title: body.title.trim().slice(0, 200), due: typeof body.due === "string" ? body.due : null, sort: 99 })
      .select("id")
      .single();
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true, id: data.id });
  }
  if (body?.action === "delete" && typeof body.id === "string") {
    const { error } = await supabase.from("admin_tasks").delete().eq("id", body.id);
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Bad request" }, { status: 400 });
}
