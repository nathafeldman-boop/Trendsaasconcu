import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAuth } from "@/lib/supabase/auth";
import { signedVideoUrls } from "@/lib/formats/server";
import { embedUrl, libraryPoster } from "@/lib/formats/embed";
import { FormatDetail } from "@/components/formats/format-detail";
import type { Breakdown, CompareResult, Fingerprint } from "@/lib/formats/types";
import niches from "@/lib/library/video-niches.json";

export const metadata: Metadata = { title: "Format viral — SaaSFounder" };

export default async function FormatPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { supabase, user } = await getAuth();
  if (!supabase || !user) return null;

  const { data: format } = await supabase
    .from("viral_formats")
    .select("id, slug, title, niche, platform, video_path, source_url, poster_path, duration_s, breakdown, fingerprint")
    .eq("slug", slug)
    .maybeSingle();
  if (!format) notFound();

  const [urls, { data: attempts }] = await Promise.all([
    signedVideoUrls([format.video_path, format.poster_path]),
    supabase
      .from("format_attempts")
      .select("id, score, result, created_at")
      .eq("user_id", user.id)
      .eq("format_id", format.id)
      .order("created_at", { ascending: true }),
  ]);

  const nicheSlug = niches.find((n) => n.name === format.niche)?.slug;

  return (
    <FormatDetail
      format={{
        id: format.id,
        title: format.title,
        niche: format.niche,
        platform: format.platform,
        duration: Number(format.duration_s),
        breakdown: format.breakdown as Breakdown,
        fingerprint: format.fingerprint as Fingerprint,
        videoUrl: (format.video_path && urls.get(format.video_path)) || null,
        posterUrl: (format.poster_path && urls.get(format.poster_path)) || libraryPoster(format.slug),
        embedUrl: embedUrl(format.source_url),
        nicheHref: nicheSlug ? `/espace/bibliotheque/videos?niche=${nicheSlug}` : "/espace/bibliotheque/videos",
      }}
      attempts={(attempts ?? []).map((a) => ({
        id: a.id,
        score: a.score,
        createdAt: a.created_at,
        result: a.result as CompareResult,
      }))}
    />
  );
}
