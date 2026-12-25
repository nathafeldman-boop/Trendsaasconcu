"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

// Shown on every page, only to people who are signed in. The check reads the
// session cookie directly: it is immediate, where asking Supabase is async and
// made the button come and go. usePathname re-reads it after each navigation,
// so it appears right after signing in.
//
// This is a slim full-width bar that occupies real space at the very top
// of the document (sticky, not fixed), so it reserves its own strip and
// every page's own header renders below it — a floating/fixed button here
// previously ended up overlapping page content once the user scrolled a
// taller page like the signup form.
const hasSession = () => /(?:^|;\s*)sb-[^=;]*-auth-token(?:\.\d+)?=[^;]/.test(document.cookie);

function subscribe(onChange: () => void) {
  window.addEventListener("focus", onChange);
  return () => window.removeEventListener("focus", onChange);
}

export function GlobalSignOut() {
  usePathname();
  const [loading, setLoading] = useState(false);
  const signedIn = useSyncExternalStore(subscribe, hasSession, () => false);

  // Lets sticky headers sit under the bar only when it is there.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-signed-in", signedIn);
  }, [signedIn]);

  async function handleSignOut() {
    const supabase = createClient();
    setLoading(true);
    if (supabase) await supabase.auth.signOut();
    // Signing out starts everything over: the questionnaire from its first
    // question, with nothing kept from the previous account in this browser.
    try {
      window.localStorage.clear();
      window.sessionStorage.clear();
    } catch {
      // storage unavailable: nothing to clear
    }
    // A hard navigation, not router.push, because Next's client-side Router
    // Cache holds other already-visited routes' rendered output in memory —
    // router.refresh() only clears the cache for the route you're currently
    // on. Without this, signing out and creating a second account in the
    // same tab could still serve a stale, signed-in-as-the-old-account
    // render for some other route until that cache entry expired.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/commencer");
  }

  if (!signedIn) return null;

  return (
    <div className="sticky top-0 z-[100] flex justify-end border-b border-ink/8 bg-canvas/95 px-4 py-2 backdrop-blur-md">
      <button
        type="button"
        onClick={handleSignOut}
        disabled={loading}
        className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ink-faint transition-colors hover:text-ink disabled:opacity-50"
      >
        <LogOut className="size-3.5" strokeWidth={1.75} />
        {loading ? "..." : "Déconnexion"}
      </button>
    </div>
  );
}
