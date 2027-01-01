"use client";

import { useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { CONSENT_KEY } from "@/lib/analytics/track";

// The cookie choice, once per visitor. Accept or refuse: refusing keeps the
// audience measurement to the current tab only (lib/analytics/track.ts).
// One thin line at the top of the page, in the flow: it never covers a button.
// Hidden on the pages creators film.
const HIDDEN = ["/roue", "/roue-noel", "/simulation", "/lancer"];

const noSubscription = () => () => {};

function savedChoice() {
  try {
    return window.localStorage.getItem(CONSENT_KEY) ?? "";
  } catch {
    return "blocked";
  }
}

export function CookieBanner() {
  const pathname = usePathname();
  const [done, setDone] = useState(false);
  const saved = useSyncExternalStore(noSubscription, savedChoice, () => "unknown");

  if (done || saved || HIDDEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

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
    setDone(true);
  };

  const button =
    "h-8 shrink-0 rounded-full border border-ink/20 px-3 font-body text-[12.5px] font-semibold text-ink transition-colors hover:bg-ink/5";

  return (
    <div
      role="region"
      aria-label="Cookies"
      className="relative z-[60] flex items-center justify-center gap-2 border-b border-ink/8 bg-canvas px-3 py-1.5"
    >
      <p className="mr-auto font-body text-[12.5px] leading-tight text-ink-muted sm:mr-2">
        🍪 Mesure d&apos;audience, sans pub.{" "}
        <a href="/confidentialite" className="underline underline-offset-2 hover:text-ink">
          Détails
        </a>
      </p>
      <button type="button" onClick={() => choose("refused")} className={button}>
        Refuser
      </button>
      <button type="button" onClick={() => choose("accepted")} className={button}>
        Accepter
      </button>
    </div>
  );
}
