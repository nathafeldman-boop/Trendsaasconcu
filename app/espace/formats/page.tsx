import type { Metadata } from "next";
import { getAuth } from "@/lib/supabase/auth";
import { signedVideoUrls } from "@/lib/formats/server";
import { libraryPoster } from "@/lib/formats/embed";
import { TabHeader } from "@/components/espace/kit";
import { FormatsBrowser } from "@/components/formats/formats-browser";
import type { VideoNiche } from "@/lib/library/video-formats";
import { matchNiches } from "@/lib/library/video-match";
import niches from "@/lib/library/video-niches.json";

export const metadata: Metadata = { title: "Formats viraux — SaaSFounder" };

// The catalog of viral formats (paid area: the /espace layout already
// redirects members without access, and RLS only returns published rows to them).
export default async function FormatsPage() {
  const { supabase, user } = await getAuth();
  if (!supabase || !user) return null;

  const [{ data: formats }, { data: attempts }, { data: progress }] = await Promise.all([
    supabase
      .from("viral_formats")
      .select("id, slug, title, niche, platform, video_path, poster_path, duration_s, shots:fingerprint->shotsPer10s")
      .order("sort")
      .order("created_at", { ascending: false }),
    supabase.from("format_attempts").select("format_id, score").eq("user_id", user.id),
    supabase.from("builder_progress").select("idea_text").eq("user_id", user.id).maybeSingle(),
  ]);
  const urls = await signedVideoUrls((formats ?? []).flatMap((f) => [f.video_path, f.poster_path]));
  const best = new Map<string, number>();
  for (const a of attempts ?? []) best.set(a.format_id, Math.max(best.get(a.format_id) ?? 0, a.score));
  const mine = matchNiches(progress?.idea_text?.trim() ?? "", niches as VideoNiche[]).map((n) => n.name);

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-7 px-4 pb-8 pt-2 sm:gap-8 sm:px-8 sm:py-8 lg:px-12 lg:py-12">
      <TabHeader
        eyebrow="Marketing · Formats viraux"
        title="Copie ce qui marche déjà."
        sub="Choisis une vidéo : on te la décortique seconde par seconde. Tourne ta version, compare-la, et tu sais exactement quoi corriger."
      />
      <FormatsBrowser
        mine={mine}
        items={(formats ?? []).map((f) => ({
          slug: f.slug,
          title: f.title,
          niche: f.niche,
          platform: f.platform,
          duration: Number(f.duration_s),
          shots: typeof f.shots === "number" ? f.shots : null,
          video: (f.video_path && urls.get(f.video_path)) || null,
          poster: (f.poster_path && urls.get(f.poster_path)) || libraryPoster(f.slug),
          score: best.get(f.id) ?? null,
        }))}
      />
    </div>
  );
}
