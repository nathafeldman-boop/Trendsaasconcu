"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Cable, ChevronsUpDown, Clapperboard, Globe, LibraryBig, Plus, Hammer, Users, LineChart, Megaphone, Rocket, ShieldCheck, Sparkles, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/track";
import { CinemaTour, openCinemaTour } from "@/components/espace/cinema-tour";
import { ContactBubble } from "@/components/contact/contact-bubble";
import { DayCheck, type DayInfo } from "@/components/espace/day-check";
import { TeamMessage, type TeamMessageData } from "@/components/espace/team-message";
import { HelpBar, Shortcuts } from "@/components/espace/shortcuts";

type Tab = { href: string; label: string; hint: string; icon: LucideIcon };

export const TABS: Tab[] = [
  { href: "/espace", label: "Création de SaaS", hint: "Idée, code, hébergement, données", icon: Hammer },
  { href: "/espace/lancement", label: "Pilote auto", hint: "On connecte tes comptes et on crée tout", icon: Rocket },
  { href: "/espace/site", label: "Mon site", hint: "Aperçu, corrections et domaine", icon: Globe },
  { href: "/espace/bibliotheque", label: "Bibliothèque", hint: "SaaS, vidéos à faire, concurrents", icon: LibraryBig },
  { href: "/espace/coach", label: "Coach IA", hint: "Il connaît tout ton projet", icon: Sparkles },
  { href: "/espace/revenus", label: "Revenus", hint: "Stripe, MRR et prix", icon: LineChart },
  { href: "/espace/visiteurs", label: "Visiteurs", hint: "Ton funnel et où sont les gens", icon: Users },
  { href: "/espace/marketing", label: "Marketing", hint: "Contenu, formats viraux, premiers clients", icon: Megaphone },
];

function isActive(pathname: string, href: string) {
  if (href === "/espace") return pathname === "/espace";
  // Formats viraux lives inside Marketing.
  if (href === "/espace/marketing" && pathname.startsWith("/espace/formats")) return true;
  return pathname.startsWith(href);
}

export function EspaceShell({
  firstName,
  hasStripeSubscription,
  isAdmin,
  activePath,
  project,
  day,
  message,
  hasCoach = false,
  children,
}: {
  firstName: string | null;
  hasStripeSubscription: boolean;
  isAdmin: boolean;
  /** Highlights this tab instead of the current URL's (the VSL screenshot captures). */
  activePath?: string;
  /** The open project, and whether there are two. */
  project?: { name: string | null; second: boolean };
  day?: DayInfo;
  /** What the team wrote to this member, until they close it. */
  message?: TeamMessageData | null;
  /** Whether the plan includes the coach: decides where « Un problème ? » leads. */
  hasCoach?: boolean;
  children: React.ReactNode;
}) {
  const currentPath = usePathname();
  const pathname = activePath ?? currentPath;

  return (
    <div className="lg:flex">
      {/* Desktop: big tabs on the left, Stripe-style. */}
      <aside className="sticky top-9 hidden h-[calc(100vh-2.25rem)] w-[288px] shrink-0 flex-col overflow-y-auto overscroll-contain [scrollbar-width:thin] border-r border-ink/8 bg-canvas-raised/40 px-4 py-6 backdrop-blur-xl lg:flex">
        <Link href="/espace" className="px-2">
          <Logo />
        </Link>
        {isAdmin && (
          <Link
            href="/admin"
            className="mx-2 mt-4 flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 font-body text-[12px] text-accent transition-colors hover:bg-accent/20"
          >
            <ShieldCheck className="size-3.5" /> Dashboard admin
          </Link>
        )}
        <p className="mt-6 px-2 font-mono text-[10px] uppercase tracking-[0.22em] text-ink-faint">
          {firstName ? `Espace de ${firstName}` : "Ton espace"}
        </p>
        {project && <ProjectButton project={project} className="mx-2 mt-2" />}
        <nav className="mt-3 flex flex-col gap-1.5">
          {TABS.map((tab) => {
            const active = isActive(pathname, tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "group relative flex items-center gap-3.5 rounded-[16px] px-3 py-3 transition-colors",
                  active ? "text-ink" : "text-ink-muted hover:bg-ink/[0.04] hover:text-ink"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="espace-tab"
                    className="glass-panel absolute inset-0 rounded-[16px]"
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  />
                )}
                {active && (
                  <span className="absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-full bg-accent shadow-[0_0_12px_var(--color-accent)]" />
                )}
                <span
                  className={cn(
                    "relative flex size-10 shrink-0 items-center justify-center rounded-[12px] border transition-colors",
                    active ? "border-accent/40 bg-accent/15 text-accent" : "border-ink/10 bg-ink/[0.03] group-hover:text-accent"
                  )}
                >
                  <tab.icon className="size-[18px]" strokeWidth={1.75} />
                </span>
                <span className="relative min-w-0">
                  <span className="block font-display text-[15px] font-medium">{tab.label}</span>
                  <span className="block truncate font-body text-[12px] text-ink-faint">{tab.hint}</span>
                </span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col gap-2 px-2">
          <button
            type="button"
            onClick={openCinemaTour}
            className="flex items-center gap-1.5 text-left font-body text-[12px] text-ink-muted transition-colors hover:text-ink"
          >
            <Clapperboard className="size-3.5 text-accent" /> Revoir le tuto
          </button>
          <Link href="/espace/connecteur" className="flex items-center gap-1.5 font-body text-[12px] text-ink-muted transition-colors hover:text-ink">
            <Cable className="size-3.5 text-accent" /> Relier mon IA
          </Link>
          {hasStripeSubscription && <ManageSubscriptionLink />}
          <Link href="/acces" className="font-body text-[12px] text-ink-faint transition-colors hover:text-ink-muted">
            J&apos;ai un code d&apos;accès
          </Link>
        </div>
      </aside>

      <main className="min-w-0 flex-1 pb-28 lg:pb-16">
        {/* Mobile header: logo only, the tabs live in the bottom bar. */}
        <header className="flex items-center justify-between px-4 py-3 sm:px-5 sm:py-5 lg:hidden">
          <Link href="/espace">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openCinemaTour}
              className="flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 font-body text-[12px] text-accent"
            >
              <Clapperboard className="size-3.5" /> <span className="max-sm:sr-only">Tuto</span>
            </button>
            {project && (
              <Link href="/espace/projets" aria-label={project.second ? "Changer de projet" : "Ajouter un projet"} className="flex size-9 items-center justify-center rounded-full border border-ink/15 text-ink">
                {project.second ? <ChevronsUpDown className="size-4" /> : <Plus className="size-4" />}
              </Link>
            )}
            {isAdmin && (
              <Link href="/admin" className="rounded-full border border-ink/15 px-3 py-1.5 font-body text-[12px] text-ink-muted">
                Admin
              </Link>
            )}
            {hasStripeSubscription && <ManageSubscriptionLink compact />}
          </div>
        </header>
        {/* The team's message already has its own answer box. */}
        {!activePath && !message && <HelpBar path={currentPath} hasCoach={hasCoach} />}
        {!activePath && message && <TeamMessage key={message.id} message={message} />}
        {children}
        {!activePath && <Shortcuts path={currentPath} />}
      </main>

      {!activePath && <CinemaTour />}
      {!activePath && day && <DayCheck info={day} />}
      {/* On a phone the bubble would sit on the coach's send button. */}
      {!activePath && !currentPath.startsWith("/espace/coach") && <ContactBubble context="member" signedIn hasCoach={hasCoach} />}

      {/* Mobile: app-style bottom tab bar. */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex overflow-x-auto [scrollbar-width:none] border-t border-ink/10 bg-canvas/90 px-1 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 backdrop-blur-xl lg:hidden">
        {TABS.map((tab) => {
          const active = isActive(pathname, tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn("flex min-w-[50px] flex-1 flex-col items-center gap-1 rounded-[12px] py-1.5", active ? "text-accent" : "text-ink-faint")}
            >
              <tab.icon className="size-5" strokeWidth={1.75} />
              <span className="whitespace-nowrap font-body text-[10px] leading-tight tracking-tight">{tab.label.replace(" de SaaS", "").replace("Bibliothèque", "Biblio")}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

/** Which SaaS is open, and the way to the other one. */
function ProjectButton({ project, className }: { project: { name: string | null; second: boolean }; className?: string }) {
  return (
    <Link href="/espace/projets" className={cn("flex items-center gap-3 rounded-[14px] border border-ink/12 px-3.5 py-2.5 transition-colors hover:border-accent/50", className)}>
      <span className="min-w-0 flex-1 truncate font-body text-[14px] font-medium text-ink">{project.name ?? "Mon projet"}</span>
      {project.second ? <ChevronsUpDown className="size-4 shrink-0 text-ink-muted" /> : <Plus className="size-4 shrink-0 text-accent-light" aria-label="Ajouter un projet" />}
    </Link>
  );
}

function ManageSubscriptionLink({ compact = false }: { compact?: boolean }) {
  const [loading, setLoading] = useState(false);

  async function open() {
    setLoading(true);
    try {
      track("billing_portal_opened");
      const res = await fetch("/api/billing-portal", { method: "POST" });
      const data = await res.json();
      if (data.url) window.location.assign(data.url);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={open}
      disabled={loading}
      className={cn(
        "text-left font-body transition-colors hover:text-ink disabled:opacity-50",
        compact ? "rounded-full border border-ink/15 px-3 py-1.5 text-[12px] text-ink-muted" : "text-[12px] text-ink-muted"
      )}
    >
      {loading ? "..." : compact ? "Abonnement" : "Gérer mon abonnement"}
    </button>
  );
}
