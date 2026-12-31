"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Flame, Play, Search, Sparkles, UserX } from "lucide-react";
import { CopyButton, Steps } from "@/components/espace/kit";
import { VIDEO_FORMATS, type VideoExample, type VideoNiche } from "@/lib/library/video-formats";
import { fillHook, potential, shortViews } from "@/lib/library/video-match";
import { librarySlug } from "@/lib/formats/embed";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/track";
import { AskCoach, GoTo } from "@/components/espace/shortcuts";

type NicheLink = Pick<VideoNiche, "slug" | "name" | "group" | "apps">;

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const href = (slug: string) => `/espace/bibliotheque/videos?niche=${slug}`;

export function VideosLibrary({ niches, mine, hasIdea, open }: { niches: NicheLink[]; mine: string[]; hasIdea: boolean; open: VideoNiche | null }) {
  const forMe = mine.map((s) => niches.find((n) => n.slug === s)).filter((n) => !!n);
  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-[22px] border border-accent/25 bg-accent/[0.06] p-4 sm:p-5">
        <p className="flex items-center gap-1.5 font-body text-[13px] font-medium text-accent">
          <Sparkles className="size-4" /> Pour ton SaaS
        </p>
        {forMe.length ? (
          <>
            <p className="mt-1.5 font-body text-[14.5px] leading-relaxed text-ink">D&apos;après ton idée, regarde ces niches en premier.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {forMe.map((n) => (
                <Chip key={n.slug} niche={n} active={open?.slug === n.slug} />
              ))}
            </div>
          </>
        ) : (
          <p className="mt-1.5 font-body text-[14.5px] leading-relaxed text-ink">
            {hasIdea ? "On n'a pas trouvé ta niche tout seul. Choisis la plus proche dans la liste plus bas." : "Choisis ta niche plus bas. Quand tu auras ton idée, on te la montrera ici directement."}
            {!hasIdea && (
              <GoTo href="/espace/bibliotheque" className="mt-2 flex">
                Trouver mon idée de SaaS
              </GoTo>
            )}
          </p>
        )}
      </section>

      {open && <NicheFormats key={open.slug} niche={open} />}
      <AllNiches niches={niches} open={open?.slug ?? null} />
    </div>
  );
}

function Chip({ niche, active, jump }: { niche: NicheLink; active: boolean; jump?: boolean }) {
  return (
    <Link
      href={jump ? `${href(niche.slug)}#formats` : href(niche.slug)}
      scroll={!!jump}
      aria-current={active ? "true" : undefined}
      className={cn(
        "rounded-full border px-3.5 py-2 font-body text-[13px] transition-colors",
        active ? "border-accent/50 bg-accent/15 text-accent" : "border-ink/12 text-ink-muted hover:text-ink"
      )}
    >
      {niche.name}
    </Link>
  );
}

function NicheFormats({ niche }: { niche: VideoNiche }) {
  return (
    <section id="formats" className="flex scroll-mt-24 flex-col gap-4">
      <div>
        <h2 className="font-display text-[22px] font-semibold leading-tight text-ink sm:text-[26px]">{niche.name}</h2>
        <p className="mt-1.5 font-body text-[13px] leading-relaxed text-ink-faint">
          Vu chez {niche.apps.slice(0, 6).join(", ")}
          {niche.apps.length > 6 && ` et ${niche.apps.length - 6} autres`}. Les vues sont celles des meilleures vidéos trouvées, parfois aidées par de la pub ou un compte déjà connu : c&apos;est ce que le format peut faire, pas une promesse.
        </p>
      </div>
      <ul className="grid items-start gap-3 lg:grid-cols-2 lg:gap-4">
        {niche.formats.map((f, i) => (
          <FormatCard key={f.id} niche={niche} format={f} first={i === 0} />
        ))}
      </ul>
    </section>
  );
}

function FormatCard({ niche, format, first }: { niche: VideoNiche; format: VideoNiche["formats"][number]; first: boolean }) {
  const [open, setOpen] = useState(false);
  const f = VIDEO_FORMATS[format.id];
  const p = potential(format.examples);
  return (
    <li className={cn("glass-panel overflow-hidden rounded-[22px]", open && "ring-1 ring-accent/30")}>
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <h3 className="font-display text-[18px] font-semibold text-ink">{f.name}</h3>
          {first && <span className="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 font-body text-[11px] text-accent">À faire en premier</span>}
          {!f.face && (
            <span className="inline-flex items-center gap-1 rounded-full border border-ink/12 px-2 py-0.5 font-body text-[11px] text-ink-muted">
              <UserX className="size-3" /> Sans se montrer
            </span>
          )}
        </div>
        <p className="mt-1.5 font-body text-[14px] leading-snug text-ink-muted">{f.what}</p>

        <div className="mt-4 flex items-center gap-3">
          <span className="flex gap-0.5" aria-hidden>
            {[1, 2, 3, 4].map((n) => (
              <Flame key={n} className={cn("size-4", n <= p.level ? "fill-accent text-accent" : "text-ink/15")} />
            ))}
          </span>
          <p className="font-body text-[13.5px] text-ink">
            <span className="font-semibold">Potentiel {p.label.toLowerCase()}</span>
            <span className="text-ink-muted">
              {" "}
              · {p.min === p.max ? `${shortViews(p.max)} vues` : `de ${shortViews(p.min)} à ${shortViews(p.max)} vues`}
            </span>
          </p>
        </div>

        <Examples examples={format.examples} />
        {format.analysis && (
          <GoTo href={`/espace/formats/${librarySlug(format.analysis)}`} className="mt-4">
            Décortiquer ce format et comparer ma vidéo
          </GoTo>
        )}
      </div>

      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          if (!open) track("library_video_opened", { niche: niche.name, format: f.name });
          setOpen(!open);
        }}
        className="flex w-full items-center justify-between border-t border-ink/8 px-4 py-3.5 text-left font-body text-[14px] font-medium text-accent sm:px-5"
      >
        {open ? "Fermer" : "Comment la faire pour mon SaaS"}
        <ChevronDown className={cn("size-5 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="flex flex-col gap-5 border-t border-ink/8 p-4 sm:p-5">
          <div>
            <p className="font-body text-[12px] text-ink-faint">Pourquoi ça marche</p>
            <p className="mt-0.5 font-body text-[14px] leading-relaxed text-ink">{f.why}</p>
          </div>
          <div className="flex flex-col gap-2">
            <p className="font-body text-[12px] text-ink-faint">Ce que tu écris à l&apos;écran</p>
            {f.hooks.map((h) => {
              const text = fillHook(h, niche.quoi);
              return (
                <div key={h} className="flex items-center justify-between gap-3 rounded-[14px] border border-ink/10 bg-ink/[0.03] py-2 pl-3.5 pr-2">
                  <p className="font-body text-[14.5px] font-medium leading-snug text-ink">{text}</p>
                  <CopyButton text={text} />
                </div>
              );
            })}
          </div>
          <Steps steps={f.steps} />
          <AskCoach question={`Écris-moi une vidéo TikTok au format « ${f.name} » pour mon SaaS : ce que je filme, ce que j'écris à l'écran et ce que je dis.`}>
            Écris-la pour moi
          </AskCoach>
        </div>
      )}
    </li>
  );
}

/** The real videos, each played in TikTok's own player once tapped. */
function Examples({ examples }: { examples: VideoExample[] }) {
  const [playing, setPlaying] = useState<string | null>(null);
  return (
    <div className="mt-4 flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {examples.map((e) => (
          <button
            key={e.id}
            type="button"
            aria-pressed={playing === e.id}
            onClick={() => setPlaying(playing === e.id ? null : e.id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-2 font-body text-[13px] transition-colors",
              playing === e.id ? "border-accent/50 bg-accent/15 text-accent" : "border-ink/12 text-ink hover:border-ink/30"
            )}
          >
            <Play className="size-3.5 fill-current" />
            {e.app} <span className="text-ink-muted">{shortViews(e.views)}</span>
          </button>
        ))}
      </div>
      {examples
        .filter((e) => e.id === playing)
        .map((e) => (
          <div key={e.id}>
            <iframe
              src={`https://www.tiktok.com/player/v1/${e.id}?rel=0&description=0&music_info=0`}
              title={`Vidéo ${e.app}`}
              allow="fullscreen; encrypted-media"
              className="mx-auto aspect-[9/16] w-full max-w-[300px] rounded-[16px] border border-ink/10 bg-black"
            />
            <a
              href={`https://www.tiktok.com/@${e.author}/${e.photo ? "photo" : "video"}/${e.id}`}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="mt-2 block text-center font-body text-[12.5px] text-ink-muted underline-offset-4 hover:text-ink hover:underline"
            >
              @{e.author} sur TikTok
            </a>
          </div>
        ))}
    </div>
  );
}

function AllNiches({ niches, open }: { niches: NicheLink[]; open: string | null }) {
  const [query, setQuery] = useState("");
  const groups = useMemo(() => {
    const q = plain(query.trim());
    const map = new Map<string, NicheLink[]>();
    for (const n of niches) {
      if (q && !plain(`${n.name} ${n.group} ${n.apps.join(" ")}`).includes(q)) continue;
      map.set(n.group, [...(map.get(n.group) ?? []), n]);
    }
    return [...map];
  }, [niches, query]);

  return (
    <section className="flex flex-col gap-5">
      <h2 className="font-display text-[20px] font-semibold text-ink">Toutes les niches</h2>
      <label className="flex items-center gap-3 rounded-[16px] border border-ink/12 bg-ink/[0.03] px-4 focus-within:border-accent/60">
        <Search className="size-4 shrink-0 text-ink-faint" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Une niche ou un SaaS : foot, Duolingo..."
          aria-label="Chercher une niche"
          className="h-12 min-w-0 flex-1 bg-transparent font-body text-[16px] text-ink outline-none placeholder:text-ink-faint"
        />
      </label>
      {groups.length ? (
        groups.map(([group, list]) => (
          <div key={group}>
            <h3 className="font-body text-[13px] font-medium text-ink-muted">{group}</h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {list.map((n) => (
                <Chip key={n.slug} niche={n} active={n.slug === open} jump />
              ))}
            </div>
          </div>
        ))
      ) : (
        <div className="rounded-[20px] border border-ink/10 p-8 text-center font-body text-[14px] text-ink-muted">
          <p>Rien ici. Essaie un autre mot.</p>
          <AskCoach question={`Quelles vidéos TikTok je fais pour un SaaS sur ce thème : ${query.trim()} ?`} className="mt-3" />
        </div>
      )}
    </section>
  );
}
