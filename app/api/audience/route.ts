import { NextResponse } from "next/server";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasFeature } from "@/lib/stripe/plans";
import { loadStats } from "@/lib/audience/server";
import { cleanDomain, FunnelSchema, PERIODS } from "@/lib/audience/types";

export const dynamic = "force-dynamic";

async function open() {
  const { supabase, user } = await getAuth();
  const admin = createAdminClient();
  if (!supabase || !admin) return { response: NextResponse.json({ error: "Not configured" }, { status: 503 }) };
  if (!user) return { response: NextResponse.json({ error: "Not authenticated" }, { status: 401 }) };
  const { data: profile } = await supabase.from("profiles").select("has_access, is_admin, plan").eq("id", user.id).single();
  if (!profile?.is_admin && (!profile?.has_access || !hasFeature(profile.plan, "stats"))) {
    return { response: NextResponse.json({ error: "plan" }, { status: 403 }) };
  }
  return { admin, userId: user.id };
}

function period(value: unknown) {
  return PERIODS.find((p) => p.days === Number(value))?.days ?? 7;
}

async function reply(admin: NonNullable<ReturnType<typeof createAdminClient>>, userId: string, days: number) {
  try {
    return NextResponse.json({ stats: await loadStats(admin, userId, days) });
  } catch (error) {
    console.error("audience:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const opened = await open();
  if ("response" in opened) return opened.response;
  return reply(opened.admin, opened.userId, period(new URL(request.url).searchParams.get("jours")));
}

/** { domain } adds or changes the site; { funnel } saves the steps. */
export async function POST(request: Request) {
  const opened = await open();
  if ("response" in opened) return opened.response;
  const { admin, userId } = opened;
  const body = (await request.json().catch(() => ({}))) as { domain?: unknown; funnel?: unknown; days?: unknown };

  if (typeof body.domain === "string") {
    const domain = cleanDomain(body.domain);
    if (!domain) return NextResponse.json({ message: "Cette adresse n'a pas l'air d'un site. Exemple : monsite.fr" }, { status: 400 });
    // The key and the history stay when the address changes.
    const { error } = await admin.from("site_stats").upsert({ user_id: userId, domain, other_host: null }, { onConflict: "user_id" });
    if (error) {
      console.error("audience: site not saved:", error.message);
      return NextResponse.json({ message: "Pas enregistré, réessaie." }, { status: 500 });
    }
  } else {
    const funnel = FunnelSchema.safeParse(body.funnel);
    if (!funnel.success || funnel.data.some((s) => s.t !== "v" && !s.v)) {
      return NextResponse.json({ message: "Il faut entre 2 et 8 étapes." }, { status: 400 });
    }
    const { error } = await admin.from("site_stats").update({ funnel: funnel.data }).eq("user_id", userId);
    if (error) {
      console.error("audience: funnel not saved:", error.message);
      return NextResponse.json({ message: "Pas enregistré, réessaie." }, { status: 500 });
    }
  }
  return reply(admin, userId, period(body.days));
}
