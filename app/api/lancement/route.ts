import { NextResponse } from "next/server";
import { memberSession } from "@/lib/site/session";
import { loadSite } from "@/lib/site/server";
import { logEvent } from "@/lib/analytics/server";

/**
 * « Finalement, pas encore en ligne ». A launched project is locked (migration
 * 0063), but many beginners declared a launch without any site: as long as no
 * site of theirs opens, they can go back to building,
 * from the first step: without a site, the ticked steps were not really done.
 */
export async function DELETE() {
  const opened = await memberSession();
  if ("response" in opened) return opened.response;
  const { userId, admin } = opened.session;
  try {
    if ((await loadSite(admin, userId))?.report?.reachable) return NextResponse.json({ message: "Ton site est en ligne : ce projet reste lancé." }, { status: 409 });
    const { error } = await admin.from("builder_progress").update({ mvp_launched: false, launched_at: null, checklist: {} }).eq("user_id", userId);
    if (error) throw new Error(error.message);
    await logEvent({ name: "launch_undone", user_id: userId, props: {} });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("launch undo:", error instanceof Error ? error.message : error);
    return NextResponse.json({ message: "Ça n'a pas marché, réessaie." }, { status: 500 });
  }
}
