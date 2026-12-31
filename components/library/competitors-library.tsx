"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Loader2, RefreshCw, Search, Swords, X } from "lucide-react";
import type { Competitor, StoredCompetitors } from "@/lib/library/types";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/track";
import { AskCoach, GoTo } from "@/components/espace/shortcuts";

const THREAT: Record<Competitor["threat"], { label: string; className: string }> = {
  fort: { label: "Concurrent direct", className: "border-accent/40 bg-accent/12 text-accent" },
  moyen: { label: "Assez proche", className: "border-ink/15 bg-ink/[0.05] text-ink" },
  faible: { label: "Plus éloigné", className: "border-ink/12 text-ink-faint" },
};

/** Links come from the model: only web addresses are ever clickable. */
const webLink = (url: string | null) => (url && /^https?:\/\//i.test(url) ? url : null);

export function CompetitorsLibrary({ idea, initial }: { idea: string; initial: StoredCompetitors | null }) {
  const [stored, setStored] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function search(regenerate: boolean) {
    setLoading(true);
    setNote(null);
    try {
      const res = await fetch("/api/competitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regenerate }),
      });
      const data = await res.json();
      track("competitors_searched", { ok: !!data.stored });
      if (data.stored) setStored(data.stored);
      if (data.message || !data.stored) setNote(data.message ?? "La recherche a échoué. Réessaie dans un moment.");
    } catch {
      setNote("La recherche a échoué. Vérifie ta connexion et réessaie.");
    } finally {
      setLoading(false);
    }
  }

  if (!idea) {
    return (
      <Panel title="Il me faut d'abord ton idée." text="Enregistre ton idée de SaaS, ou pars d'une piste de la bibliothèque. L'IA cherchera ensuite qui la vend déjà.">
        <Link href="/espace#idee" className="inline-flex h-11 items-center rounded-full bg-accent px-6 font-body text-[14px] font-semibold text-canvas">
          Choisir mon idée
        </Link>
        <Link href="/espace/bibliotheque" className="inline-flex h-11 items-center rounded-full border border-ink/15 px-5 font-body text-[14px] text-ink-muted hover:text-ink">
          Voir les meilleurs SaaS
        </Link>
      </Panel>
    );
  }

  if (loading) {
    return (
      <div role="status" className="glass-panel flex items-center gap-4 rounded-[22px] p-6">
        <Loader2 className="size-6 shrink-0 animate-spin text-accent" />
        <div>
          <p className="font-body text-[15px] text-ink">L&apos;IA cherche tes concurrents sur le web et lit leurs prix...</p>
          <p className="mt-1 font-body text-[13px] text-ink-faint">Compte environ une minute. Reste sur la page.</p>
        </div>
      </div>
    );
  }

  const current = stored?.key === idea ? stored : null;
  const message = note && <p role="status" className="font-body text-[13.5px] leading-relaxed text-ink-muted">{note}</p>;

  if (!current) {
    return (
      <div className="flex flex-col gap-4">
        <Panel
          title={stored ? "Ton idée a changé." : "Qui vend déjà ça ?"}
          text={
            stored
              ? "L'analyse précédente portait sur ton ancienne idée. Relance la recherche pour la nouvelle."
              : "Avoir des concurrents est bon signe : des gens paient déjà pour ce problème. Voyons lesquels, et où te placer."
          }
          quote={idea}
        >
          <button type="button" onClick={() => search(false)} className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-6 font-body text-[14px] font-semibold text-canvas">
            <Search className="size-4" /> Trouver mes concurrents
          </button>
        </Panel>
        {message}
      </div>
    );
  }

  const { competitors, gap, price_advice, first_move } = current.result;
  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-[22px] border border-accent/30 bg-accent/[0.06] p-5 sm:p-6">
        <h2 className="font-display text-[20px] font-semibold text-ink">Ta place à prendre</h2>
        <p className="mt-2 font-body text-[15px] leading-relaxed text-ink">{gap}</p>
        <dl className="mt-4 grid gap-4 border-t border-ink/8 pt-4 sm:grid-cols-2">
          <Line label="Ton prix" text={price_advice} />
          <Line label="À faire cette semaine" text={first_move} />
        </dl>
      </section>

      <ul className="grid items-start gap-3 lg:grid-cols-2 lg:gap-4">
        {competitors.map((c) => (
          <CompetitorCard key={c.url} c={c} />
        ))}
      </ul>

      <div className="flex flex-wrap gap-x-5 gap-y-2.5">
        <GoTo href="/espace#guide">Continuer à construire mon SaaS</GoTo>
        <AskCoach question={`Mes concurrents sont ${competitors.slice(0, 4).map((c) => c.name).join(", ")}. Comment je fais mieux qu'eux ?`}>Comment faire mieux qu&apos;eux</AskCoach>
      </div>

      <div className="flex flex-col items-start gap-3">
        {message}
        <button type="button" onClick={() => search(true)} className="inline-flex items-center gap-2 rounded-full border border-ink/12 px-4 py-2 font-body text-[13px] text-ink-muted hover:text-ink">
          <RefreshCw className="size-3.5" /> Refaire la recherche
        </button>
        <p className="font-body text-[12.5px] leading-relaxed text-ink-faint">
          Recherche du {new Date(current.at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}. Les prix changent : vérifie sur le site avant de fixer le tien.
        </p>
      </div>
    </div>
  );
}

function Panel({ title, text, quote, children }: { title: string; text: string; quote?: string; children: React.ReactNode }) {
  return (
    <section className="glass-panel rounded-[22px] p-5 sm:p-7">
      <h2 className="font-display text-[21px] font-semibold text-ink">{title}</h2>
      <p className="mt-2 max-w-xl font-body text-[14.5px] leading-relaxed text-ink-muted">{text}</p>
      {quote && <p className="mt-4 line-clamp-4 whitespace-pre-line rounded-[14px] border border-ink/10 bg-ink/[0.03] p-4 font-body text-[14px] leading-relaxed text-ink">{quote}</p>}
      <div className="mt-5 flex flex-wrap gap-2.5">{children}</div>
    </section>
  );
}

function Line({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <dt className="font-body text-[12px] text-ink-faint">{label}</dt>
      <dd className="mt-0.5 font-body text-[14px] leading-relaxed text-ink">{text}</dd>
    </div>
  );
}

function CompetitorCard({ c }: { c: Competitor }) {
  const site = webLink(c.url);
  const source = webLink(c.source_url);
  return (
    <li className="glass-panel flex flex-col gap-4 rounded-[22px] p-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-[18px] font-semibold text-ink">{c.name}</h3>
          <span className={cn("rounded-full border px-2 py-0.5 font-body text-[11px]", THREAT[c.threat].className)}>{THREAT[c.threat].label}</span>
        </div>
        <p className="mt-1.5 font-body text-[14px] leading-relaxed text-ink-muted">{c.what}</p>
      </div>
      <dl className="grid grid-cols-2 gap-3">
        <Line label="Son prix" text={c.price ?? "À voir sur son site"} />
        <Line label="Pour qui" text={c.audience} />
      </dl>
      <ul className="flex flex-col gap-1.5 font-body text-[13.5px] leading-relaxed text-ink-muted">
        {c.strengths.slice(0, 3).map((s) => (
          <li key={s} className="flex gap-2">
            <Check aria-label="Point fort" className="mt-1 size-3.5 shrink-0 text-success" /> {s}
          </li>
        ))}
        {c.weaknesses.slice(0, 3).map((s) => (
          <li key={s} className="flex gap-2">
            <X aria-label="Point faible" className="mt-1 size-3.5 shrink-0 text-ink-faint" /> {s}
          </li>
        ))}
      </ul>
      <div className="rounded-[14px] border border-accent/25 bg-accent/[0.06] p-3.5">
        <p className="flex items-center gap-1.5 font-body text-[12.5px] font-medium text-accent">
          <Swords className="size-3.5" /> Comment faire mieux
        </p>
        <p className="mt-1 font-body text-[14px] leading-relaxed text-ink">{c.beat}</p>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 font-body text-[13px] text-ink-muted">
        {site && (
          <a href={site} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 hover:text-ink">
            Voir le site <ArrowUpRight className="size-3.5" />
          </a>
        )}
        {source && source !== site && (
          <a href={source} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 hover:text-ink">
            Où on l&apos;a lu <ArrowUpRight className="size-3.5" />
          </a>
        )}
      </div>
    </li>
  );
}
