import { NextResponse } from "next/server";
import { cleanDomain } from "@/lib/audience/types";
import { memberSession } from "@/lib/site/session";
import { readDns } from "@/lib/site/dns";

export const maxDuration = 20;

/** Where a domain points right now. */
export async function POST(request: Request) {
  const opened = await memberSession();
  if ("response" in opened) return opened.response;
  const body = (await request.json().catch(() => null)) as { domain?: unknown } | null;
  const domain = typeof body?.domain === "string" ? cleanDomain(body.domain) : null;
  if (!domain) return NextResponse.json({ message: "Écris ton domaine, par exemple mon-saas.fr" }, { status: 400 });
  return NextResponse.json({ dns: await readDns(domain) });
}
