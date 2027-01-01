import { NextResponse } from "next/server";
import { memberSession } from "@/lib/site/session";
import { refreshSite, siteAddress } from "@/lib/site/server";
import { logEvent } from "@/lib/analytics/server";

export const maxDuration = 30;

/** Saves the address of the member's site ({ url }), or reads it again (no url). */
export async function POST(request: Request) {
  const opened = await memberSession();
  if ("response" in opened) return opened.response;
  const { userId, admin } = opened.session;
  const body = (await request.json().catch(() => null)) as { url?: unknown } | null;

  let url: string | undefined;
  if (body?.url !== undefined) {
    const address = typeof body.url === "string" ? siteAddress(body.url) : null;
    if (!address) return NextResponse.json({ message: "Cette adresse ne marche pas. Colle le lien de ton site, par exemple mon-saas.vercel.app" }, { status: 400 });
    url = address;
  }
  try {
    const site = await refreshSite(admin, userId, url);
    if (url) await logEvent({ name: "member_site_saved", user_id: userId, props: { host: new URL(url).hostname, reachable: site?.report?.reachable ?? null } });
    return NextResponse.json({ site });
  } catch (error) {
    console.error("site:", error instanceof Error ? error.message : error);
    return NextResponse.json({ message: "On n'a pas pu lire ton site. Réessaie dans un instant." }, { status: 502 });
  }
}
