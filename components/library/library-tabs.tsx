import Link from "next/link";
import { cn } from "@/lib/utils";

const VIEWS = [
  { id: "saas", href: "/espace/bibliotheque", label: "Meilleurs SaaS" },
  { id: "concurrents", href: "/espace/bibliotheque/concurrents", label: "Mes concurrents" },
] as const;

export function LibraryTabs({ active }: { active: (typeof VIEWS)[number]["id"] }) {
  return (
    <nav aria-label="Bibliothèque" className="grid grid-cols-2 gap-1 rounded-full border border-ink/10 bg-ink/[0.03] p-1 sm:max-w-[420px]">
      {VIEWS.map((v) => (
        <Link
          key={v.id}
          href={v.href}
          aria-current={v.id === active ? "page" : undefined}
          className={cn(
            "rounded-full px-4 py-2.5 text-center font-body text-[13.5px] font-medium transition-colors",
            v.id === active ? "bg-ink text-canvas" : "text-ink-muted hover:text-ink"
          )}
        >
          {v.label}
        </Link>
      ))}
    </nav>
  );
}
