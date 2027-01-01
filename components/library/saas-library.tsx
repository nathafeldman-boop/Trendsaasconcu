"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ChevronDown, Lightbulb, Loader2, Search } from "lucide-react";
import type { LibrarySaas } from "@/lib/library/types";
import { createClient } from "@/lib/supabase/client";
import { CopyButton } from "@/components/espace/kit";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/track";
import { AskCoach } from "@/components/espace/shortcuts";

const ALL = "Tous";
const EASY = "Facile à refaire";
const FRENCH = "Français";

const LEVEL: Record<LibrarySaas["level"], string> = {
  Facile: "border-success/30 bg-success/10 text-success",
  Moyen: "border-ink/15 bg-ink/[0.05] text-ink-muted",
  Difficile: "border-ink/12 text-ink-faint",
};

/** Lowercase without accents, so « creation » finds « Création ». */
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function SaasLibrary({ items, userId, hasIdea, locked }: { items: LibrarySaas[]; userId: string; hasIdea: boolean; locked: boolean }) {
  const [filter, setFilter] = useState(ALL);
  const [query, setQuery] = useState("");
  const [openSlug, setOpenSlug] = useState<string | null>(null);

  const filters = useMemo(() => [ALL, EASY, FRENCH, ...new Set(items.map((s) => s.category))], [items]);
  const shown = useMemo(() => {
    const q = plain(query.trim());
    return items
      .filter((s) => filter === ALL || (filter === EASY ? s.level === "Facile" : filter === FRENCH ? s.french : s.category === filter))
      .filter((s) => !q || plain(`${s.name} ${s.what} ${s.audience} ${s.category} ${s.angle}`).includes(q))
      .sort((a, b) => b.rank - a.rank);
  }, [items, filter, query]);

  return (
    <div className="flex flex-col gap-4">
      <label className="flex items-center gap-3 rounded-[16px] border border-ink/12 bg-ink/[0.03] px-4 focus-within:border-accent/60">
        <Search className="size-4 shrink-0 text-ink-faint" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Un métier, un problème, un nom..."
          aria-label="Chercher un SaaS"
          className="h-12 min-w-0 flex-1 bg-transparent font-body text-[16px] text-ink outline-none placeholder:text-ink-faint"
        />
      </label>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={f === filter}
            onClick={() => setFilter(f)}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-2 font-body text-[13px] transition-colors",
              f === filter ? "border-accent/50 bg-accent/15 text-accent" : "border-ink/12 text-ink-muted hover:text-ink"
            )}
          >
            {f}
          </button>
        ))}
      </div>

      <p className="font-body text-[12.5px] leading-relaxed text-ink-faint">
        {shown.length} SaaS. Les revenus sont ceux annoncés par les fondateurs à la date indiquée, avec la source. Ce ne sont pas des promesses : la plupart des SaaS gagnent beaucoup moins.
      </p>

      {shown.length ? (
        <ul className="grid items-start gap-3 lg:grid-cols-2 lg:gap-4">
          {shown.map((s) => (
            <SaasCard
              key={s.slug}
              saas={s}
              open={openSlug === s.slug}
              onToggle={() => {
                if (openSlug !== s.slug) track("library_opened", { saas: s.name });
                setOpenSlug(openSlug === s.slug ? null : s.slug);
              }}
              userId={userId}
              hasIdea={hasIdea} locked={locked}
            />
          ))}
        </ul>
      ) : (
        <div className="rounded-[20px] border border-ink/10 p-8 text-center font-body text-[14px] text-ink-muted">
          <p>Rien ici. Essaie un autre mot ou un autre filtre.</p>
          <AskCoach question={`Donne-moi 3 idées de SaaS simples à construire sur ce thème : ${query.trim()}`} className="mt-3">
            Demander 3 idées au coach
          </AskCoach>
        </div>
      )}
    </div>
  );
}

function SaasCard({ saas: s, open, onToggle, userId, hasIdea, locked }: { saas: LibrarySaas; open: boolean; onToggle: () => void; userId: string; hasIdea: boolean; locked: boolean }) {
  return (
    <li className={cn("glass-panel overflow-hidden rounded-[22px]", open && "ring-1 ring-accent/30")}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3.5 p-4 text-left sm:p-5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[13px] border border-accent/25 bg-accent/10 font-display text-[18px] font-semibold text-accent">
          {s.name[0]}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-display text-[17px] font-semibold text-ink">{s.name}</span>
            <span className={cn("rounded-full border px-2 py-0.5 font-body text-[11px]", LEVEL[s.level])}>{s.level}</span>
          </span>
          <span className="mt-1 block font-body text-[14px] leading-snug text-ink-muted">{s.what}</span>
          <span className="mt-3 block font-display text-[16px] font-semibold text-accent">{s.revenue}</span>
          <span className="block font-body text-[12px] text-ink-faint">{s.when}</span>
        </span>
        <ChevronDown className={cn("mt-1 size-5 shrink-0 text-ink-faint transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
            <div className="flex flex-col gap-4 border-t border-ink/8 p-4 sm:p-5">
              <dl className="grid gap-3 sm:grid-cols-2">
                <Fact label="Qui paie" text={s.audience} />
                {s.price && <Fact label="Son prix" text={s.price} />}
              </dl>
              <Fact label="Comment il a démarré" text={s.start} />
              <Fact label="Pourquoi ça marche" text={s.why} />
              <Angle saas={s} userId={userId} hasIdea={hasIdea} locked={locked} />
              <div className="flex flex-wrap gap-x-5 gap-y-2 font-body text-[13px]">
                {s.url && <Out href={s.url}>Voir le site</Out>}
                <Out href={s.source.url}>Source : {s.source.label}</Out>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function Fact({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <p className="font-body text-[12px] text-ink-faint">{label}</p>
      <p className="mt-0.5 font-body text-[14px] leading-relaxed text-ink">{text}</p>
    </div>
  );
}

function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-ink-muted underline-offset-4 hover:text-ink hover:underline">
      {children} <ArrowUpRight className="size-3.5" />
    </a>
  );
}

/** The version the member could build, one tap away from being their project. */
function Angle({ saas, userId, hasIdea, locked }: { saas: LibrarySaas; userId: string; hasIdea: boolean; locked: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "confirm" | "saving" | "error">("idle");

  async function use() {
    // A launched project keeps its idea: another one goes in a second project.
    if (locked) return router.push("/espace/projets");
    if (hasIdea && state !== "confirm") return setState("confirm");
    setState("saving");
    const supabase = createClient();
    const { error } = supabase
      ? await supabase.from("builder_progress").upsert({ user_id: userId, idea_text: saas.angle, has_idea: true })
      : { error: true };
    if (error) return setState("error");
    track("library_idea_used", { saas: saas.name });
    router.push("/espace#idee");
    router.refresh();
  }

  return (
    <div className="rounded-[16px] border border-accent/25 bg-accent/[0.06] p-4">
      <p className="flex items-center gap-1.5 font-body text-[13px] font-medium text-accent">
        <Lightbulb className="size-4" /> Ta version
      </p>
      <p className="mt-1.5 font-body text-[14.5px] leading-relaxed text-ink">{saas.angle}</p>
      {state === "confirm" && <p className="mt-3 font-body text-[13px] text-ink-muted">Ça remplace l&apos;idée actuelle de ton projet. On y va ?</p>}
      {state === "error" && <p className="mt-3 font-body text-[13px] text-red-400">Pas enregistré. Vérifie ta connexion et réessaie.</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={use}
          disabled={state === "saving"}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-4 font-body text-[13.5px] font-semibold text-canvas disabled:opacity-60"
        >
          {state === "saving" && <Loader2 className="size-4 animate-spin" />}
          {state === "confirm" ? "Oui, remplacer" : locked ? "En faire mon deuxième projet" : "Partir de cette idée"}
        </button>
        {state === "confirm" ? (
          <button type="button" onClick={() => setState("idle")} className="h-10 px-3 font-body text-[13px] text-ink-muted hover:text-ink">
            Annuler
          </button>
        ) : (
          <CopyButton text={saas.angle} />
        )}
      </div>
    </div>
  );
}
