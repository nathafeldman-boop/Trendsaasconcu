import { NextResponse } from "next/server";
import { z } from "zod";
import { memberSession } from "@/lib/site/session";
import { MAX_FILES } from "@/lib/hosting/files";
import { HostingProblem, hostingReady, prepareUpload, renameHosted } from "@/lib/hosting/server";

const Body = z.union([
  z.object({ files: z.array(z.object({ path: z.string().min(1).max(300), size: z.number().int().min(0) })).min(1).max(MAX_FILES + 1) }),
  z.object({ name: z.string().min(1).max(80) }),
]);

/** { files }: the permissions to send a site. { name }: changes its address. */
export async function POST(request: Request) {
  if (!hostingReady()) return NextResponse.json({ message: "L'hébergement arrive bientôt." }, { status: 503 });
  const opened = await memberSession();
  if ("response" in opened) return opened.response;
  const { userId, admin } = opened.session;
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ message: "On n'a pas compris ces fichiers. Réessaie." }, { status: 400 });
  try {
    if ("name" in body.data) return NextResponse.json({ hosted: await renameHosted(admin, userId, body.data.name) });
    return NextResponse.json(await prepareUpload(admin, userId, body.data.files));
  } catch (error) {
    if (error instanceof HostingProblem) return NextResponse.json({ message: error.message }, { status: 400 });
    console.error("hosting:", error instanceof Error ? error.message : error);
    return NextResponse.json({ message: "Ça n'a pas marché. Réessaie dans un instant." }, { status: 502 });
  }
}
