import type { Metadata } from "next";
import Link from "next/link";
import { Play } from "lucide-react";
import { getAuth } from "@/lib/supabase/auth";
import { signedVideoUrls } from "@/lib/formats/server";
import { TabHeader } from "@/components/espace/kit";
import { fmtTime } from "@/lib/formats/types";

export const metadata: Metadata = { title: "Formats viraux — SaaSFounder" };

// The catalog of viral formats (paid area: the /espace layout already
// redirects members without access, and RLS only returns published rows to them).
export default async function FormatsPage() {
  const { supabase, user } = await getAuth();
  if (!supabase || !user) return null;

  const [{ data: formats }, { data: attempts }] = await Promise.all([
    supabase
      .from("viral_formats")
      .select("id, slug, title, niche, platform, video_path, poster_path, duration_s, fingerprint")
      .order("sort")
      .order("created_at", { ascending: false }),
    supabase.from("format_attempts").select("format_id, score").eq("user_id", user.id),
  ]);
  const urls = await signedVideoUrls((formats ?? []).flatMap((f) => [f.video_path, f.poster_path]));
  const best = new Map<string, number>();
  for (const a of attempts ?? []) best.set(a.format_id, Math.max(best.get(a.format_id) ?? 0, a.score));

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-7 px-4 pb-8 pt-2 sm:gap-8 sm:px-8 sm:py-8 lg:px-12 lg:py-12">
      <TabHeader
        eyebrow="Marketing · Formats viraux"
        title="Copie ce qui marche déjà."
        sub="Choisis un format, on te le décortique seconde par seconde. Tourne ta version, compare-la : tu sais exactement quoi corriger."
      />

      {!formats?.length ? (
        <div className="rounded-[20px] border border-ink/10 bg-raised p-8 text-center font-body text-[15px] text-ink-muted">
          Les premiers formats arrivent très bientôt.
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {formats.map((f) => {
            const score = best.get(f.id);
            const fp = f.fingerprint as { shotsPer10s?: number };
            return (
              <li key={f.id}>
                <Link
                  href={`/espace/formats/${f.slug}`}
                  className="group block overflow-hidden rounded-[18px] border border-ink/10 bg-raised transition-all hover:-translate-y-0.5 hover:border-accent/50"
                >
                  <div className="relative aspect-[9/16] bg-black">
                    {f.video_path && urls.get(f.video_path) ? (
                      <video
                        src={`${urls.get(f.video_path)}#t=0.5`}
                        muted
                        playsInline
                        preload="metadata"
                        className="size-full object-cover opacity-90 transition-opacity group-hover:opacity-100"
                      />
                    ) : f.poster_path && urls.get(f.poster_path) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={urls.get(f.poster_path)} alt="" className="size-full object-cover opacity-90 transition-opacity group-hover:opacity-100" />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-black/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-white">
                      {f.platform}
                    </span>
                    {score != null && (
                      <span className="absolute right-2.5 top-2.5 rounded-full bg-accent px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
                        {score} %
                      </span>
                    )}
                    <span className="absolute left-1/2 top-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 backdrop-blur transition-transform group-hover:scale-110">
                      <Play className="size-5 fill-white text-white" />
                    </span>
                    <div className="absolute inset-x-0 bottom-0 p-3">
                      <p className="font-display text-[15px] font-semibold leading-tight text-white sm:text-[16px]">{f.title}</p>
                      <p className="mt-1 font-body text-[11px] text-white/70">
                        {fmtTime(Number(f.duration_s))}
                        {fp.shotsPer10s != null && ` · ${fp.shotsPer10s} plans / 10 s`}
                        {f.niche && ` · ${f.niche}`}
                      </p>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
