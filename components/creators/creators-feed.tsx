import { ExternalLink, Flame, Clock } from "lucide-react";
import type { FeedVideo } from "@/lib/creators/store";
import { formatViews } from "@/lib/creators/program";

function when(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" });
}

function Row({ v, rank }: { v: FeedVideo; rank?: number }) {
  return (
    <a
      href={v.url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-3 rounded-[12px] px-3 py-2.5 font-body transition-colors hover:bg-ink/[0.05]"
    >
      {rank !== undefined && <span className="w-6 shrink-0 text-center font-display text-[15px] font-semibold text-ink">{rank}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-semibold text-ink">{v.name}</span>
        <span className="block truncate text-[12px] text-ink-faint">
          @{v.handle} · {v.platform === "tiktok" ? "TikTok" : "Instagram"} · {when(v.postedAt)}
        </span>
      </span>
      <span className="shrink-0 text-[14px] font-semibold tabular-nums text-ink">{formatViews(v.views)} vues</span>
      <ExternalLink className="size-3.5 shrink-0 text-ink-faint" />
    </a>
  );
}

/** The other creators' videos: what works, to get ideas. */
export function CreatorsFeed({ latest, top }: { latest: FeedVideo[]; top: FeedVideo[] }) {
  if (!latest.length) return null;
  return (
    <section className="mt-8 rounded-[20px] border border-ink/10 p-5 font-body">
      <h2 className="font-display text-[22px] font-semibold leading-tight text-ink">Les vidéos des autres créateurs</h2>
      <p className="mt-1 text-[14px] text-ink-muted">Regarde ce qui marche chez les autres et inspire-toi. Clique pour ouvrir la vidéo.</p>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
            <Flame className="size-3.5" /> Les plus vues
          </p>
          {top.map((v, i) => (
            <Row key={v.key} v={v} rank={i + 1} />
          ))}
        </div>
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
            <Clock className="size-3.5" /> Les plus récentes
          </p>
          <div className="max-h-[520px] overflow-y-auto">
            {latest.map((v) => (
              <Row key={v.key} v={v} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
