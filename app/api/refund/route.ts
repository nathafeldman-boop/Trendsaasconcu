import { NextResponse } from "next/server";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { evaluate, purchaseOf, WINDOW_MS } from "@/lib/refund/eligibility";
import { logEvent } from "@/lib/analytics/server";
import { sendEmail } from "@/lib/email/send";
import { SUPPORT_EMAIL } from "@/lib/legal";

// The 48-hour guarantee request. GET: where the member stands. POST {check}:
// checks the links without saving. POST: saves the request, only when every
// condition is met (checked again here, whatever the page showed).

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function context() {
  const { user } = await getAuth();
  const admin = createAdminClient();
  if (!user || !admin) return null;
  return { user, admin };
}

export async function GET() {
  const ctx = await context();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: existing } = await ctx.admin.from("refund_requests").select("created_at, status").eq("user_id", ctx.user.id).maybeSingle();
  const purchase = await purchaseOf(ctx.admin, ctx.user.id);
  return NextResponse.json({
    existing,
    purchaseAt: purchase?.purchaseAt ?? null,
    deadline: purchase ? new Date(new Date(purchase.purchaseAt).getTime() + WINDOW_MS).toISOString() : null,
    expired: purchase ? Date.now() > new Date(purchase.purchaseAt).getTime() + WINDOW_MS : false,
    active: purchase?.active ?? false,
  });
}

function links(value: unknown) {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string").slice(0, 10).map((v) => v.slice(0, 300)) : [];
}

export async function POST(request: Request) {
  const ctx = await context();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);

  const { data: existing } = await ctx.admin.from("refund_requests").select("id").eq("user_id", ctx.user.id).maybeSingle();
  if (existing) return NextResponse.json({ ok: false, problems: ["Tu as déjà fait ta demande : on te répond sous 72 h."] });

  const purchase = await purchaseOf(ctx.admin, ctx.user.id);
  if (!purchase) return NextResponse.json({ ok: false, problems: ["Aucun paiement trouvé sur ton compte."] });

  const result = await evaluate(purchase, { day1: links(body?.day1), day2: links(body?.day2) });
  const problems = [...result.problems];
  if (body?.noSale !== true) problems.push("Coche la case : tu confirmes n'avoir fait aucune vente.");
  const ok = problems.length === 0;
  if (body?.check || !ok) return NextResponse.json({ ok, problems, day1: result.day1, day2: result.day2, videos: result.videos });

  const { error } = await ctx.admin.from("refund_requests").insert({
    user_id: ctx.user.id,
    purchase_at: purchase.purchaseAt,
    plan: purchase.plan,
    videos: result.videos,
    checks: { day1: result.day1, day2: result.day2, unverified: result.videos.filter((v) => !v.verified).length, noSale: true },
  });
  if (error) {
    console.error("refund request insert failed:", error.message);
    return NextResponse.json({ ok: false, problems: ["Enregistrement impossible, réessaie dans un instant."] }, { status: 500 });
  }
  await logEvent({ name: "refund_requested", user_id: ctx.user.id, props: { plan: purchase.plan } });
  await sendEmail({
    to: SUPPORT_EMAIL,
    subject: `Demande de remboursement (garantie 48 h) : ${ctx.user.email ?? ctx.user.id}`,
    text: `Nouvelle demande, conditions vérifiées.\nCompte : ${ctx.user.email}\nFormule : ${purchase.plan}\nAchat : ${purchase.purchaseAt}\nVidéos :\n${result.videos.map((v) => `- jour ${v.day} ${v.url}${v.verified ? "" : " (date à vérifier)"}`).join("\n")}\n\nÀ traiter dans /admin/remboursements puis dans Stripe.`,
    html: `<p>Nouvelle demande, conditions vérifiées : ${ctx.user.email} (${purchase.plan}).</p><p>À traiter dans /admin/remboursements puis dans Stripe.</p>`,
    idempotencyKey: `refund-request-${ctx.user.id}`,
  });
  // The member's receipt: the request is being looked at.
  if (ctx.user.email) {
    await sendEmail({
      to: ctx.user.email,
      subject: "Ta demande de remboursement est en cours de traitement",
      text: "Bonjour,\n\nNous avons bien reçu ta demande de remboursement : elle est en cours de traitement.\n\nNous vérifions tes vidéos par rapport aux conditions de la garantie 48 h et nous revenons vers toi sous 72 heures avec notre réponse.\n\nLes conditions : https://www.saasfounder.fr/remboursement\n\nL'équipe SaaSFounder",
      html: '<div style="font-family:system-ui,-apple-system,sans-serif;font-size:16px;line-height:1.55;color:#111;max-width:520px"><p>Bonjour,</p><p>Nous avons bien reçu ta demande de remboursement : <strong>elle est en cours de traitement</strong>.</p><p>Nous vérifions tes vidéos par rapport aux conditions de la garantie 48 h et nous revenons vers toi sous 72 heures avec notre réponse.</p><p>Les conditions : <a href="https://www.saasfounder.fr/remboursement">saasfounder.fr/remboursement</a></p><p>L\'équipe SaaSFounder</p></div>',
      idempotencyKey: `refund-ack-${ctx.user.id}`,
    });
  }
  return NextResponse.json({ ok: true });
}
