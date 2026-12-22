import { Trophy } from "lucide-react";
import type { BoardRow } from "@/lib/creators/store";
import { CONTEST, contestStatus, formatEuros, formatViews } from "@/lib/creators/program";
import { cn } from "@/lib/utils";

// The leaderboard, shown to every creator from the contest start. Creators
// see everyone's rank but only their own views and earnings; the admin view
// (compact) shows everything.

const MEDALS = ["🥇", "🥈", "🥉"];

function day(iso: string, opts: Intl.DateTimeFormatOptions) {
  return new Date(iso).toLocaleString("fr-FR", { timeZone: "Europe/Paris", ...opts });
}

export function Leaderboard({ board, meId, compact = false }: { board: BoardRow[]; meId?: string; compact?: boolean }) {
  const status = contestStatus();
  if (status === "before") return null;
  const ended = status === "ended";
  const endLabel = day(new Date(new Date(CONTEST.end).getTime() - 1000).toISOString(), { day: "numeric", month: "long" });
  const me = board.find((r) => r.id === meId);
  // Other creators' numbers stay private on a creator's own page.
  const showNumbers = (id: string) => compact || id === meId;

  return (
    <section className="mt-8 rounded-[20px] border-2 border-accent/50 bg-accent/[0.06] p-5 font-body">
      <h2 className="flex items-center gap-2 font-display text-[22px] font-semibold leading-tight text-ink">
        <Trophy className="size-5 text-accent" /> {ended ? "Classement final" : `Le classement, jusqu'au ${endLabel}`}
      </h2>
      <p className="mt-1.5 text-[14px] leading-relaxed text-ink-muted">
        Du {day(CONTEST.start, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} au {endLabel} à minuit : on classe ce que
        rapportent les vidéos publiées pendant cette période. Primes sur ce montant : <strong className="text-ink">1er +{CONTEST.prizes[0]} %</strong>,{" "}
        <strong className="text-ink">2e +{CONTEST.prizes[1]} %</strong>, <strong className="text-ink">3e +{CONTEST.prizes[2]} %</strong>. Tout le
        monde est payé normalement en plus.{" "}
        {ended ? "Les primes sont ajoutées à ton solde." : "La prime s'ajoute à ton solde à la fin du classement."}
      </p>

      {!compact && (
        <p className="mt-3 rounded-[12px] bg-ink/[0.05] px-3 py-2.5 text-[14px] text-ink">
          {me ? (
            <>
              Tu es <strong>{me.rank === 1 ? "1er" : `${me.rank}e`}</strong> sur {board.length}.
            </>
          ) : (
            "Tu n'apparais pas dans le classement ? C'est que tu n'as pas encore posté de vidéo. Poste ta première vidéo pour y entrer."
          )}
        </p>
      )}

      {board.length === 0 ? (
        <p className="mt-4 text-[14px] text-ink-muted">Personne n&apos;est encore classé : poste ta vidéo et prends la 1re place.</p>
      ) : (
        <ol className="mt-4 flex flex-col gap-1.5">
          {board.map((r) => (
            <li
              key={r.id}
              className={cn(
                "flex items-center gap-3 rounded-[12px] px-3 py-2.5",
                r.id === meId ? "bg-accent/20 ring-1 ring-accent/60" : r.rank <= 3 ? "bg-ink/[0.05]" : ""
              )}
            >
              <span className="w-8 shrink-0 text-center font-display text-[17px] font-semibold text-ink">{(r.earnedCents > 0 && MEDALS[r.rank - 1]) || `${r.rank}`}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold text-ink">
                  {r.name}
                  {r.id === meId && <span className="ml-1.5 text-[12px] font-normal text-accent">(toi)</span>}
                </span>
                <span className="block truncate text-[12px] text-ink-faint">@{r.handle}</span>
              </span>
              <span className="shrink-0 text-right">
                {showNumbers(r.id) ? (
                  <>
                    <span className="block text-[15px] font-semibold tabular-nums text-ink">{formatEuros(r.earnedCents)}</span>
                    <span className="block text-[12px] tabular-nums text-ink-faint">
                      {formatViews(r.views)} vues · {formatViews(r.totalViews)} au total
                    </span>
                    {r.prizePct > 0 && (
                      <span className="block text-[12px] font-semibold text-success">
                        +{formatEuros(r.prizeCents)} ({r.prizePct} %)
                      </span>
                    )}
                  </>
                ) : (
                  r.prizePct > 0 && <span className="block text-[12px] font-semibold text-success">Prime +{r.prizePct} %</span>
                )}
              </span>
            </li>
          ))}
        </ol>
      )}
      {!ended && <p className="mt-3 text-[12px] text-ink-faint">Tous les créateurs qui ont posté au moins une vidéo, du premier au dernier. Le classement compte les vidéos publiées depuis le début du concours ; tu ne vois que tes propres vues et gains. Mis à jour toutes les 10 minutes.</p>}
    </section>
  );
}
