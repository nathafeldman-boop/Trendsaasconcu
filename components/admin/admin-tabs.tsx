"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type AdminTab = { id: string; label: string; badge?: string; content: ReactNode };

/** Chapters for the creators admin: one click, no scrolling. Remembers the tab in the URL hash. */
export function AdminTabs({ tabs }: { tabs: AdminTab[] }) {
  const [active, setActive] = useState(tabs[0]?.id);
  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      if (tabs.some((t) => t.id === id)) setActive(id);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [tabs]);
  const pick = (id: string) => {
    setActive(id);
    history.replaceState(null, "", `#${id}`);
  };
  return (
    <div className="mt-6">
      <div className="sticky top-0 z-20 -mx-5 overflow-x-auto bg-canvas/90 px-5 py-2 backdrop-blur [scrollbar-width:none] sm:-mx-8 sm:px-8">
        <div className="flex w-max gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => pick(t.id)}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 font-body text-[14px] font-semibold transition",
                active === t.id ? "border-ink bg-ink text-canvas" : "border-ink/15 text-ink-muted hover:text-ink",
              )}
            >
              {t.label}
              {t.badge && (
                <span className={cn("rounded-full px-2 py-0.5 text-[11.5px]", active === t.id ? "bg-canvas/20" : "bg-ink/10")}>{t.badge}</span>
              )}
            </button>
          ))}
        </div>
      </div>
      {/* Only the open tab is rendered: switching stays instant with lots of videos. */}
      <div className="mt-4">{tabs.find((t) => t.id === active)?.content}</div>
    </div>
  );
}
