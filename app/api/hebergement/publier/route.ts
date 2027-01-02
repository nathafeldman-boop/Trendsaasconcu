import { NextResponse } from "next/server";
import { memberSession } from "@/lib/site/session";
import { HostingProblem, hostingReady, publishUpload } from "@/lib/hosting/server";

export const maxDuration = 45;

/** Every file is there ({ ticket }): the new version goes online. */
export async function POST(request: Request) {
  if (!hostingReady()) return NextResponse.json({ message: "L'hébergement arrive bientôt." }, { status: 503 });
  const opened = await memberSession();
  if ("response" in opened) return opened.response;
  const ticket = (await request.json().catch(() => null))?.ticket;
  if (typeof ticket !== "string" || ticket.length > 2000) return NextResponse.json({ message: "L'envoi a expiré. Recommence." }, { status: 400 });
  try {
    return NextResponse.json(await publishUpload(opened.session.admin, opened.session.userId, ticket, "espace"));
  } catch (error) {
    if (error instanceof HostingProblem) return NextResponse.json({ message: error.message }, { status: 400 });
    console.error("hosting publish:", error instanceof Error ? error.message : error);
    return NextResponse.json({ message: "Ton site n'est pas parti. Réessaie dans un instant." }, { status: 502 });
  }
}
