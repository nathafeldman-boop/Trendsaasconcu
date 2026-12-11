"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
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
            </div>
          );
        })}
      </div>
    </div>
  );
}

export type SuspectRow = { id: string; creator: string; handle: string; url: string; platform: string; views: number; postedAt: string; reasons: string[] };

/** Videos worth a look before they count: big view counts, someone else's account, posted before joining. */
export function SuspectVideos({ rows }: { rows: SuspectRow[] }) {
  const [done, setDone] = useState<Record<string, "ok" | "rejected">>({});
  async function act(id: string, kind: "ok" | "rejected") {
    const body =
      kind === "ok"
        ? { action: "video-verified", videoId: id, verified: true }
        : { action: "video-status", videoId: id, status: "rejected", reason: "Vidéo qui n'est pas la sienne ou vues suspectes" };
    const res = await fetch("/api/admin/creators", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    if (res?.ok) setDone((d) => ({ ...d, [id]: kind }));
    else window.alert("Enregistrement impossible");
  }
  if (!rows.length) return <p className="font-body text-ink-muted">Aucune vidéo suspecte pour l&apos;instant.</p>;
  return (
    <div className="flex flex-col gap-2">
      <p className="font-body text-[13px] text-ink-muted">
        Vidéos à 4 000 vues ou plus, publiées par un autre compte, publiées avant l&apos;inscription du créateur, ou avec des vues qui montent trop vite. « C&apos;est bon » les retire de cette liste ; « Refuser » les retire des vues, du RPM et des gains.
      </p>
      {rows.map((r) => (
        <div key={r.id} className={`glass-panel rounded-[14px] px-4 py-3 ${done[r.id] ? "opacity-50" : ""}`}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-[14px]">
            <span className="font-semibold text-ink">{r.creator}</span>
            <span className="text-ink-faint">@{r.handle}</span>
            <span className="font-semibold text-ink">{formatViews(r.views)} vues</span>
            <span className="text-ink-muted">{when(r.postedAt)}</span>
            <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13px] text-accent underline underline-offset-2">
              Ouvrir sur {r.platform === "tiktok" ? "TikTok" : "Instagram"} <ExternalLink className="size-3" />
            </a>
            <span className="ml-auto flex gap-2">
              {done[r.id] ? (
                <span className="text-[13px] font-semibold text-ink">{done[r.id] === "ok" ? "Validée" : "Refusée"}</span>
              ) : (
                <>
                  <button type="button" onClick={() => act(r.id, "ok")} className="rounded-full bg-emerald-500/15 px-3 py-1 text-[13px] font-semibold text-emerald-400">
                    C&apos;est bon
                  </button>
                  <button type="button" onClick={() => act(r.id, "rejected")} className="rounded-full bg-red-500/15 px-3 py-1 text-[13px] font-semibold text-red-400">
                    Refuser
                  </button>
                </>
              )}
            </span>
          </div>
          <ul className="mt-1.5 font-body text-[12.5px] text-amber-400">
            {r.reasons.map((x) => (
              <li key={x}>⚠️ {x}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
