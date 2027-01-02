import Link from "next/link";
import { Check, ChevronDown, Lock } from "lucide-react";
import { hasFeature, isPlanId, planFor, UNLOCKS } from "@/lib/stripe/plans";

/** « J'ai accès à quoi ? »: what the member's own plan opens, and what it doesn't. */
export function PlanContents({ plan, open = false }: { plan: string | null; open?: boolean }) {
  if (!plan || !isPlanId(plan)) return null;
  const mine = UNLOCKS.filter((u) => hasFeature(plan, u.feature));
  const more = UNLOCKS.filter((u) => !hasFeature(plan, u.feature));
  return (
    <details open={open} className="group rounded-[20px] border border-ink/12 bg-ink/[0.025] px-5 py-4">
      <summary className="flex min-h-7 cursor-pointer list-none items-center justify-between gap-3 font-body text-[15px] font-semibold text-ink">
        Ce que contient ta formule ({planFor(plan).label})
        <ChevronDown className="size-4 shrink-0 text-ink-faint transition-transform group-open:rotate-180" />
      </summary>
      <ul className="mt-4 flex flex-col gap-2.5">
        {[...mine.map((u) => u.label), "L'aide de l'équipe : tu écris, on te répond", "La bibliothèque : des SaaS qui marchent et des vidéos à refaire", "La vérification de ton site"].map((label) => (
          <li key={label} className="flex gap-2.5 font-body text-[15px] leading-snug text-ink">
            <Check className="mt-0.5 size-4 shrink-0 text-success" strokeWidth={3} /> {label}
          </li>
        ))}
      </ul>
      {more.length > 0 && (
        <>
          <p className="mt-5 font-body text-[14px] font-semibold text-ink-muted">Dans les autres formules</p>
          <ul className="mt-2.5 flex flex-col gap-2">
            {more.map((u) => (
              <li key={u.feature} className="flex gap-2.5 font-body text-[14px] leading-snug text-ink-muted">
                <Lock className="mt-0.5 size-3.5 shrink-0 text-ink-faint" /> {u.label}
              </li>
            ))}
          </ul>
        </>
      )}
      {more.length > 0 && <Link href="/tarifs" className="mt-4 inline-block font-body text-[14px] font-medium text-accent-light underline-offset-4 hover:underline">Changer de formule</Link>}
    </details>
  );
}
