"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { VideoPlayer } from "@/components/admin/creators-admin";
import type { CreatorPost } from "@/lib/creators/store";
import { formatEuros, formatViews } from "@/lib/creators/program";

export type VideoRow = { creator: string; post: CreatorPost };

function when(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
}

/** Every post of every creator, as compact rows; "Voir ici" plays it inline. */
export function CreatorVideos({ rows, ranked = false }: { rows: VideoRow[]; ranked?: boolean }) {
  const [q, setQ] = useState("");
  const shown = rows.filter((r) => !q || r.creator.toLowerCase().includes(q.toLowerCase()));
  if (!rows.length) return <p className="font-body text-ink-muted">Aucune vidéo pour l&apos;instant.</p>;
  return (
    <div>
      {!ranked && (
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filtrer par créateur…"
          className="mb-3 w-full max-w-sm rounded-[12px] border border-ink/15 bg-transparent px-4 py-2.5 font-body text-[14px] text-ink outline-none focus:border-ink/40"
        />
      )}
      <div className="flex flex-col gap-2">
        {shown.map(({ creator, post }, i) => {
          const video = post.counted === "instagram" ? post.instagram : (post.tiktok ?? post.instagram);
          return (
            <div key={post.key} className="glass-panel rounded-[14px] px-4 py-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-[14px]">
                {ranked && <span className="w-7 font-display text-[18px] font-bold text-ink">{i + 1}</span>}
                <span className="min-w-[120px] font-semibold text-ink">{creator}</span>
                <span className="text-ink-muted">{when(post.postedAt)}</span>
                <span className="font-semibold text-ink">{formatViews(post.views)} vues</span>
                <span className="text-ink-muted">{formatEuros(post.earnedCents)}</span>
                {post.carousel && <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[11.5px] text-ink-muted">carrousel</span>}
                {!post.counted && <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[11.5px] text-red-300">non comptée</span>}
                <span className="ml-auto flex items-center gap-3">
                  {post.tiktok && (
                    <a href={post.tiktok.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13px] text-ink-muted hover:text-ink">
                      TikTok <ExternalLink className="size-3" />
                    </a>
                  )}
                  {post.instagram && (
                    <a href={post.instagram.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13px] text-ink-muted hover:text-ink">
                      Insta <ExternalLink className="size-3" />
                    </a>
                  )}
                </span>
              </div>
              {video && (
                <div className="mt-2">
                  <VideoPlayer video={video} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
