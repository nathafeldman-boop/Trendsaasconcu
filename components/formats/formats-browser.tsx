"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Play, Search } from "lucide-react";
import { AskCoach, GoTo } from "@/components/espace/shortcuts";
import { fmtTime } from "@/lib/formats/types";
import { cn } from "@/lib/utils";

export type FormatCardData = {
  slug: string;
  title: string;
  niche: string | null;
  platform: string;
  duration: number;
  shots: number | null;
  video: string | null;
  poster: string | null;
  score: number | null;
};

const PAGE = 24;
const MINE = "Pour ton SaaS";
const ALL = "Toutes les niches";
const TRIED = "Mes essais";

/** Lowercase without accents, so « creation » finds « Création ». */
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function FormatsBrowser({ items, mine }: { items: FormatCardData[]; mine: string[] }) {
  const hasMine = items.some((f) => f.niche && mine.includes(f.niche));
  const [filter, setFilter] = useState(hasMine ? MINE : ALL);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const niches = useMemo(() => [...new Set(items.flatMap((f) => (f.niche ? [f.niche] : [])))].sort((a, b) => a.localeCompare(b, "fr")), [items]);
  const quick = [...(hasMine ? [MINE] : []), ALL, ...(items.some((f) => f.score != null) ? [TRIED] : [])];
  const shown = useMemo(() => {
    const q = plain(query.trim());
    // A search looks everywhere, whatever the filter.
    if (q) return items.filter((f) => plain(`${f.title} ${f.niche ?? ""}`).includes(q));
    if (filter === ALL) return items;
    if (filter === MINE) return mine.flatMap((n) => items.filter((f) => f.niche === n));
    if (filter === TRIED) return items.filter((f) => f.score != null);
    return items.filter((f) => f.niche === filter);
  }, [items, filter, query, mine]);

  function pick(next: string) {
    setFilter(next);
    setQuery("");
    setLimit(PAGE);
  }

  if (!items.length) {
    return <div className="rounded-[20px] border border-ink/10 bg-raised p-8 text-center font-body text-[15px] text-ink-muted">Les premiers formats arrivent très bientôt.</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <label className="flex flex-1 items-center gap-3 rounded-[16px] border border-ink/12 bg-ink/[0.03] px-4 focus-within:border-accent/60">
          <Search className="size-4 shrink-0 text-ink-faint" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Une app, un format : Shopify, POV..."
            aria-label="Chercher une vidéo"
            className="h-12 min-w-0 flex-1 bg-transparent font-body text-[16px] text-ink outline-none placeholder:text-ink-faint"
          />
        </label>
        <select
          value={niches.includes(filter) && !query ? filter : ""}
          onChange={(e) => pick(e.target.value || ALL)}
          aria-label="Choisir une niche"
          className="h-12 rounded-[16px] border border-ink/12 bg-canvas-raised px-4 font-body text-[16px] text-ink outline-none focus:border-accent/60 sm:w-[260px]"
        >
          <option value="">Choisir une niche</option>
          {niches.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {quick.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={f === filter && !query}
            onClick={() => pick(f)}
            className={cn(
              "rounded-full border px-3.5 py-2 font-body text-[13px] transition-colors",
              f === filter && !query ? "border-accent/50 bg-accent/15 text-accent" : "border-ink/12 text-ink-muted hover:text-ink"
            )}
          >
            {f}
          </button>
        ))}
        <span className="ml-auto font-body text-[12.5px] text-ink-faint">
          {shown.length} vidéo{shown.length > 1 ? "s" : ""}
        </span>
      </div>

      {shown.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {shown.slice(0, limit).map((f) => (
            <Card key={f.slug} f={f} />
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-[20px] border border-ink/10 p-8 text-center font-body text-[14px] text-ink-muted">
          <p>Rien ici. Essaie un autre mot ou une autre niche.</p>
          <AskCoach question={`Quel format de vidéo TikTok je fais pour mon SaaS ? Je cherchais : ${query.trim()}`} />
        </div>
      )}

      {shown.length > limit && (
        <button
          type="button"
          onClick={() => setLimit(limit + PAGE)}
          className="mx-auto h-11 rounded-full border border-ink/15 px-6 font-body text-[14px] font-medium text-ink hover:border-accent/50"
        >
          Voir plus de vidéos
        </button>
      )}
      <GoTo href="/espace/bibliotheque/videos">Tu ne sais pas laquelle choisir ? Vois les vidéos à faire dans ta niche</GoTo>
    </div>
  );
}

function Card({ f }: { f: FormatCardData }) {
  return (
    <li>
      <Link
        href={`/espace/formats/${f.slug}`}
        className="group block overflow-hidden rounded-[18px] border border-ink/10 bg-raised transition-all hover:-translate-y-0.5 hover:border-accent/50"
      >
        <div className="relative aspect-[9/16] bg-black">
          {f.video ? (
            <video src={`${f.video}#t=0.5`} muted playsInline preload="metadata" className="size-full object-cover opacity-90 transition-opacity group-hover:opacity-100" />
          ) : f.poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={f.poster} alt="" loading="lazy" className="size-full object-cover opacity-90 transition-opacity group-hover:opacity-100" />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
          <span className="absolute left-2.5 top-2.5 rounded-full bg-black/60 px-2.5 py-1 font-body text-[11px] text-white">{f.platform}</span>
          {f.score != null && <span className="absolute right-2.5 top-2.5 rounded-full bg-accent px-2.5 py-1 font-mono text-[11px] font-semibold text-white">{f.score} %</span>}
          <span className="absolute left-1/2 top-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 backdrop-blur transition-transform group-hover:scale-110">
            <Play className="size-5 fill-white text-white" />
          </span>
          <div className="absolute inset-x-0 bottom-0 p-3">
            <p className="font-display text-[15px] font-semibold leading-tight text-white sm:text-[16px]">{f.title}</p>
            <p className="mt-1 font-body text-[11.5px] leading-snug text-white/75">
              {fmtTime(f.duration)}
              {f.shots != null && ` · ${f.shots} plans / 10 s`}
              {f.niche && ` · ${f.niche}`}
            </p>
          </div>
        </div>
      </Link>
    </li>
  );
}
