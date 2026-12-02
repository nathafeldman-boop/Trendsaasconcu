import { NextResponse } from "next/server";
import { setTiktokHandle } from "@/lib/creators/store";
import { cleanTiktok } from "@/lib/creators/program";

// A creator renames their TikTok account from their personal page.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : "";
  const handle = cleanTiktok(body?.handle);
  if (!handle) return NextResponse.json({ error: "Ton @ TikTok n'a pas l'air valide." }, { status: 400 });
  const result = await setTiktokHandle(token, handle);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}
