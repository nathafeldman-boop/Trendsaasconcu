"use client";

import { createContext, useContext } from "react";
import Link from "next/link";
import { ArrowRight, LifeBuoy, Sparkles } from "lucide-react";
import { coachHref, shortcutsFor } from "@/lib/espace/shortcuts";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/track";

/** Whether the member's plan includes the coach: without it, its links lead to the team. */
export const HasCoach = createContext(true);

/** Bottom of every member page: the questions people have there, each one opening the right page. */
export function Shortcuts({ path }: { path: string }) {
  const hasCoach = useContext(HasCoach);
  const items = shortcutsFor(path, hasCoach);
  if (!items.length) return null;
  return (
    <section aria-label="Raccourcis" className="mx-auto max-w-[1100px] px-4 pb-10 pt-2 sm:px-8 lg:px-12">
      <h2 className="font-display text-[20px] font-semibold text-ink">Et maintenant ?</h2>
      <ul className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
        {items.map((s) => (
          <li key={s.ask}>
            <Link
              href={s.href}
              onClick={() => track("shortcut_clicked", { from: path, to: s.go })}
              className="group flex h-full items-center justify-between gap-4 rounded-[18px] border border-ink/10 bg-ink/[0.025] px-4 py-3.5 transition-colors hover:border-accent/45 hover:bg-accent/[0.06]"
            >
              <span>
                <span className="block font-body text-[13.5px] leading-snug text-ink-muted">{s.ask}</span>
                <span className="mt-0.5 block font-body text-[15px] font-semibold text-ink">{s.go}</span>
              </span>
              <ArrowRight className="size-5 shrink-0 text-accent transition-transform group-hover:translate-x-1" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A small link placed right where someone can get stuck. */
export function GoTo({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      onClick={() => track("shortcut_clicked", { from: window.location.pathname, to: href.split("?")[0] })}
      className={cn("inline-flex items-center gap-1.5 font-body text-[13.5px] font-medium text-accent underline-offset-4 hover:underline", className)}
    >
      {children} <ArrowRight className="size-3.5 shrink-0" />
    </Link>
  );
}

/** « Ça bloque ? »: the coach opens with the problem already written. */
export function AskCoach({ question, children = "Demander au coach", other = "Nous écrire", className }: { question: string; children?: React.ReactNode; /** Said instead on plans without the coach. */ other?: string; className?: string }) {
  const hasCoach = useContext(HasCoach);
  return (
    <GoTo href={coachHref(question)} className={className}>
      {hasCoach ? <Sparkles className="size-3.5 shrink-0" /> : <LifeBuoy className="size-3.5 shrink-0" />} {hasCoach ? children : other}
    </GoTo>
  );
}

/** Top of every member page: where to go when something is stuck. Without the coach in the plan, the same page lets them write to the team. */
export function HelpBar({ path, hasCoach }: { path: string; hasCoach: boolean }) {
  if (path.startsWith("/espace/coach")) return null;
  const Icon = hasCoach ? Sparkles : LifeBuoy;
  return (
    <div className="mx-auto max-w-[1100px] px-4 pt-1 sm:px-8 lg:px-12 lg:pt-6">
      <Link
        href="/espace/coach"
        onClick={() => track("shortcut_clicked", { from: path, to: hasCoach ? "Barre d'aide : coach" : "Barre d'aide : équipe" })}
        className="group flex min-h-11 items-center gap-2.5 rounded-[14px] border border-accent/25 bg-accent/[0.07] px-4 py-2 font-body text-[14px] leading-snug text-ink-muted transition-colors hover:border-accent/50"
      >
        <Icon className="size-4 shrink-0 text-accent-light" />
        <span className="min-w-0 flex-1">
          Un problème ? <span className="font-semibold text-ink">{hasCoach ? "Demande au coach IA" : "Écris-nous, on t'aide"}</span>
        </span>
        <ArrowRight className="size-4 shrink-0 text-accent transition-transform group-hover:translate-x-1" />
      </Link>
    </div>
  );
}
