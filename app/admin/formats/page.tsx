import { createAdminClient } from "@/lib/supabase/admin";
import { signedVideoUrls } from "@/lib/formats/server";
import { FormatsAdmin } from "@/components/formats/formats-admin";
import type { ViralFormat } from "@/lib/formats/types";

export const dynamic = "force-dynamic";

// Admin catalog of "Formats viraux" (the layout already checks is_admin).
export default async function AdminFormatsPage() {
  const admin = createAdminClient();
  const { data } = admin
    ? await admin.from("viral_formats").select("*").order("sort").order("created_at", { ascending: false })
    : { data: [] };
  const formats = (data ?? []) as ViralFormat[];
  const urls = await signedVideoUrls(formats.flatMap((f) => [f.video_path, f.poster_path]));
  return (
    <div className="mx-auto max-w-[1100px] px-5 pb-10 pt-6">
      <h1 className="font-display text-[28px] font-semibold text-ink">Formats viraux</h1>
      <p className="mt-1 max-w-2xl font-body text-[14px] text-ink-muted">
        Ajoute une vidéo virale : elle est analysée (coupes, hook, texte, rythme, appel à l&apos;action), tu corriges si besoin, puis tu publies. Seuls les membres payants voient le catalogue.
      </p>
      <FormatsAdmin initial={formats.map((f) => ({ ...f, videoUrl: (f.video_path && urls.get(f.video_path)) || null, posterUrl: (f.poster_path && urls.get(f.poster_path)) || null }))} />
    </div>
  );
}
