import { NextResponse } from "next/server";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { getAuth } from "@/lib/supabase/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateParsed } from "@/lib/claude/generate";
import { openAiSession, recordUsage } from "@/lib/claude/guard";
import { embedUrl } from "@/lib/formats/embed";
import { BreakdownSchema, FORMAT_SYSTEM, FormatAnalysisSchema, FramesInput, formatAnalysisMessage } from "@/lib/formats/ai";

// Admin side of "Formats viraux": upload a reference video, let Claude break
// it down, then save / publish / delete. Writes use the service role, after
// checking the caller is an admin.
export const maxDuration = 60;

const BUCKET = "viral-formats";

async function requireAdmin() {
  const { supabase, user } = await getAuth();
  if (!supabase || !user) return null;
  const { data } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
  return data?.is_admin ? createAdminClient() : null;
}

const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "format";

const SaveSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(120),
  niche: z.string().trim().max(60).nullable().optional(),
  platform: z.string().trim().max(30).default("TikTok"),
  video_path: z.string().min(3).max(300).nullable(),
  // Link to the original TikTok / Instagram post: shown with the platform's
  // player, and our analysis copy of the video is then deleted.
  source_url: z.string().trim().url().max(300).nullable().optional(),
  poster_path: z.string().min(3).max(300).nullable().optional(),
  breakdown: BreakdownSchema,
  fingerprint: FramesInput.shape.fingerprint,
  published: z.boolean().default(false),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const action = body?.action;

  // Claude's breakdown of an uploaded video (charged to the admin's AI budget).
  if (action === "analyze") {
    const opened = await openAiSession();
    if ("response" in opened) return opened.response;
    if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const input = FramesInput.safeParse(body);
    if (!input.success) return NextResponse.json({ error: "Images invalides" }, { status: 400 });
    const response = await generateParsed({
      // Room for the whole JSON: a cut-off answer can't be parsed.
      max_tokens: 12000,
      output_config: { effort: "low", format: betaZodOutputFormat(FormatAnalysisSchema) },
      system: FORMAT_SYSTEM,
      messages: [formatAnalysisMessage(input.data.frames, input.data.fingerprint)],
    });
    if (!response) return NextResponse.json({ error: "Claude n'est pas configuré" }, { status: 503 });
    await recordUsage(opened.session, response.model, response.usage);
    const parsed = FormatAnalysisSchema.safeParse(response.parsed_output);
    if (!parsed.success) return NextResponse.json({ error: "Analyse inutilisable, réessaie" }, { status: 502 });
    return NextResponse.json(parsed.data);
  }

  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  // Where the browser uploads the video (straight to storage, no size limit on our side).
  if (action === "upload-url" && typeof body.name === "string") {
    const ext = (body.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "mp4";
    const path = `${Date.now()}-${slugify(body.name.replace(/\.[^.]+$/, ""))}.${ext}`;
    const { data, error } = await admin.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error || !data) return NextResponse.json({ error: error?.message ?? "Upload impossible" }, { status: 500 });
    return NextResponse.json({ path, token: data.token });
  }

  if (action === "save") {
    const input = SaveSchema.safeParse(body);
    if (!input.success) return NextResponse.json({ error: "Champs invalides" }, { status: 400 });
    const { id, ...f } = input.data;
    const embedded = !!f.source_url && !!embedUrl(f.source_url);
    if (f.source_url && !embedded) return NextResponse.json({ error: "Lien TikTok ou Instagram non reconnu" }, { status: 400 });
    if (embedded && f.video_path) await admin.storage.from(BUCKET).remove([f.video_path]);
    const row = {
      ...f,
      niche: f.niche || null,
      source_url: embedded ? f.source_url : null,
      video_path: embedded ? null : f.video_path,
      duration_s: f.fingerprint.duration,
    };
    if (!row.video_path && !row.source_url) return NextResponse.json({ error: "Vidéo manquante" }, { status: 400 });
    if (id) {
      const { error } = await admin.from("viral_formats").update(row).eq("id", id);
      return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true, id });
    }
    const slug = `${slugify(f.title)}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await admin.from("viral_formats").insert({ ...row, slug }).select("id").single();
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true, id: data.id });
  }

  if (action === "publish" && typeof body.id === "string") {
    const { error } = await admin.from("viral_formats").update({ published: body.published === true }).eq("id", body.id);
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true });
  }

  if (action === "delete" && typeof body.id === "string") {
    const { data } = await admin.from("viral_formats").select("video_path, poster_path").eq("id", body.id).maybeSingle();
    const { error } = await admin.from("viral_formats").delete().eq("id", body.id);
    const files = [data?.video_path, data?.poster_path].filter((x): x is string => !!x);
    if (!error && files.length) await admin.storage.from(BUCKET).remove(files);
    return error ? NextResponse.json({ error: error.message }, { status: 400 }) : NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Bad request" }, { status: 400 });
}
