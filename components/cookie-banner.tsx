"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { CONSENT_KEY } from "@/lib/analytics/track";

// The cookie choice, once per visitor. Accept or refuse: refusing keeps the
// audience measurement to the current tab only (lib/analytics/track.ts).
// Hidden on the pages creators film.
const HIDDEN = ["/roue", "/roue-noel", "/simulation"];

export function CookieBanner() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let choice: string | null = null;
    try {
      choice = window.localStorage.getItem(CONSENT_KEY);
    } catch {
      return;
    }
    if (!choice) {
      const timer = setTimeout(() => setOpen(true), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  if (!open || HIDDEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

  const choose = (value: "accepted" | "refused") => {
    try {
      window.localStorage.setItem(CONSENT_KEY, value);
      if (value === "refused") {
        window.localStorage.removeItem("sf_aid");
        window.localStorage.removeItem("sf_src");
      }
    } catch {
      // storage blocked: nothing kept anyway
    }
    setOpen(false);
  };

  return (
    <div className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-[560px] rounded-2xl border border-ink/10 bg-canvas/95 p-4 shadow-2xl backdrop-blur sm:bottom-5">
      <p className="font-body text-[13.5px] leading-relaxed text-ink-muted">
        🍪 On utilise des cookies nécessaires au site et une mesure d&apos;audience anonyme, sans publicité.{" "}
        <a href="/confidentialite" className="underline underline-offset-2 hover:text-ink">
          En savoir plus
        </a>
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => choose("refused")}
          className="h-10 flex-1 rounded-full border border-ink/15 font-body text-[14px] font-semibold text-ink transition-colors hover:bg-ink/5"
        >
          Refuser
        </button>
        <button
          type="button"
          onClick={() => choose("accepted")}
          className="h-10 flex-1 rounded-full bg-ink font-body text-[14px] font-semibold text-canvas transition-transform hover:scale-[1.02]"
        >
          Accepter
        </button>
      </div>
    </div>
  );
}
