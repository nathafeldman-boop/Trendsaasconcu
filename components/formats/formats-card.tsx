import Link from "next/link";
import { ArrowRight, Flame, GitCompareArrows, Scissors } from "lucide-react";

// Entry to "Formats viraux" from the Marketing tab.
export function FormatsCard() {
  return (
    <Link
      href="/espace/formats"
      data-tour="formats"
      className="group relative block overflow-hidden rounded-[22px] border border-accent/30 bg-gradient-to-br from-accent/[0.14] via-raised to-raised p-5 transition-all hover:-translate-y-0.5 hover:border-accent/60 sm:p-6"
    >
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-accent/20 text-accent-light">
          <Flame className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-accent">Nouveau · Formats viraux</p>
          <h2 className="mt-1.5 font-display text-[20px] font-semibold leading-tight text-ink sm:text-[22px]">Copie les vidéos qui cartonnent.</h2>
          <p className="mt-2 font-body text-[14px] leading-relaxed text-ink-muted">
            Chaque format décortiqué seconde par seconde. Tourne ta version, compare-la et vois ton score de fidélité monter.
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-body text-[12.5px] text-ink-faint">
            <span className="inline-flex items-center gap-1.5"><Scissors className="size-3.5 text-accent" /> Hook, rythme, texte, CTA</span>
            <span className="inline-flex items-center gap-1.5"><GitCompareArrows className="size-3.5 text-accent" /> Score + corrections à la seconde</span>
          </div>
        </div>
        <ArrowRight className="mt-1 size-5 shrink-0 text-accent transition-transform group-hover:translate-x-1" />
      </div>
    </Link>
  );
}
