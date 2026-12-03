import { NextResponse } from "next/server";
import { declareInstagramViews } from "@/lib/creators/store";
import { parseViews } from "@/lib/creators/program";

// A creator updates the views of one of their Instagram reels from their page.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token : "";
  const videoId = typeof body?.videoId === "string" ? body.videoId : "";
  const views = parseViews(body?.views);
  const result = await declareInstagramViews(token, videoId, views);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}
