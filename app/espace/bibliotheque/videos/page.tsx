import type { Metadata } from "next";
import { getAuth } from "@/lib/supabase/auth";
import { TabHeader } from "@/components/espace/kit";
import { LibraryTabs } from "@/components/library/library-tabs";
import { VideosLibrary } from "@/components/library/videos-library";
import type { VideoNiche } from "@/lib/library/video-formats";
import { matchNiches } from "@/lib/library/video-match";
import data from "@/lib/library/video-niches.json";

export const metadata: Metadata = { title: "Vidéos à faire — SaaSFounder" };

const NICHES = data as VideoNiche[];

// ?niche=<slug> opens a niche; without it, the one closest to the member's
// idea. Only the open niche's videos are sent to the browser.
export default async function VideosPage({ searchParams }: { searchParams: Promise<{ niche?: string }> }) {
  const { supabase, user } = await getAuth();
  if (!supabase || !user) return null;
  const [{ niche: slug }, { data: progress }] = await Promise.all([
    searchParams,
    supabase.from("builder_progress").select("idea_text").eq("user_id", user.id).maybeSingle(),
  ]);
  const idea = progress?.idea_text?.trim() ?? "";
  const mine = matchNiches(idea, NICHES);
  const open = NICHES.find((n) => n.slug === slug) ?? mine[0] ?? null;

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-6 px-4 pb-8 pt-2 sm:px-8 sm:py-8 lg:px-12 lg:py-12">
      <TabHeader
        eyebrow="Bibliothèque"
        title="Les vidéos à faire pour ton SaaS."
        sub="On a regardé les TikToks les plus vus sur des centaines de SaaS et gardé les formats qui reviennent, niche par niche."
      />
      <LibraryTabs active="videos" />
      <VideosLibrary
        niches={NICHES.map((n) => ({ slug: n.slug, name: n.name, group: n.group, apps: n.apps }))}
        mine={mine.map((n) => n.slug)}
        hasIdea={!!idea}
        open={open}
      />
    </div>
  );
}
