"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { translateAuthError } from "@/lib/supabase/auth-error";
import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { track } from "@/lib/analytics/track";
import { checkoutExtras } from "@/lib/checkout-choices";
import { belongsInSpace } from "@/lib/member";

export function LoginForm({ onSuccess }: { onSuccess?: () => void }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const plan = searchParams.get("plan");
  const offer = searchParams.get("offer") === "exit" ? "exit" : undefined;
  const next = searchParams.get("next");
  const [loading, setLoading] = useState(false);
  // /auth/callback sends failed Google sign-ins back here with ?erreur=google.
  const [error, setError] = useState<string | null>(() =>
    searchParams.get("erreur") === "google"
      ? "La connexion avec Google n'a pas abouti. Réessaie, ou connecte-toi avec ton email."
      : null
  );
  const supabase = createClient();

  // Arriving from a pricing card (?plan=) goes straight to Stripe checkout
  // instead of the dashboard; arriving from elsewhere with ?next= (e.g. the
  // access-code page) returns there instead of the default /espace.
  async function complete() {
    if (onSuccess) {
      setLoading(false);
      onSuccess();
      return;
    }
    if (plan) {
      track("checkout_clicked", { plan, from: "login" });
      try {
        const res = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // The welcome offer's countdown and the pricing page's boxes carry over.
          body: JSON.stringify({ planId: plan, offer, ...checkoutExtras(), returnTo: "/tarifs" }),
        });
        const data = await res.json();
        if (data.url) {
          window.location.assign(data.url);
          return;
        }
        // The terms box wasn't ticked in this tab: back to the pricing page
        // (static, nothing account-specific a cached render could hold).
        if (res.status === 400) {
          router.push("/tarifs");
          return;
        }
      } catch {
        // fall through below
      }
    }
    // Hard navigation, not router.push: Next's client Router Cache can
    // still be holding another route's render from whoever was signed in
    // before this login, and router.refresh() alone only clears the cache
    // for the current route, not others already visited in this tab.
    const target = next === "/commencer" && (await belongsInSpace()) ? "/espace" : next || "/espace";
    window.location.assign(target);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!supabase) {
      complete();
      return;
    }

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");

    setLoading(true);
    let navigating = false;
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setError(translateAuthError(signInError));
        return;
      }
      track("login", { method: "email", plan });
      navigating = true;
      await complete();
    } catch {
      setError("Impossible de contacter le serveur. Vérifie ta connexion et réessaie.");
    } finally {
      // Once heading to Stripe or the next page, the button stays in its
      // loading state instead of flicking back while that page loads.
      if (!navigating) setLoading(false);
    }
  }

  return (
    <div>
      <GoogleSignIn next={plan ? "/tarifs" : next || "/espace"} onSignedIn={complete} />
      {/* method="post": a tap before the page has loaded must never put the password in the URL. */}
      <form method="post" onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Input label="Ton email" name="email" type="email" placeholder="camille@exemple.fr" autoComplete="email" required />
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-ink-muted"
            >
              Mot de passe
            </label>
            <Link
              href="/mot-de-passe-oublie"
              className="font-body text-[12px] text-ink-faint underline underline-offset-2 hover:text-ink-muted"
            >
              Mot de passe oublié ?
            </Link>
          </div>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="h-[52px] rounded-lg border border-ink/12 bg-accent/5 px-4 font-body text-[15px] text-ink outline-none transition-colors duration-150 focus:border-accent/60 focus:bg-accent/[0.08]"
          />
        </div>

        {error && (
          <p className="font-body text-[13px] leading-relaxed text-red-400">{error}</p>
        )}

        <Button type="submit" showArrow={false} disabled={loading} className="mt-1 w-full">
          {loading ? "Connexion en cours..." : "Me connecter"}
        </Button>
      </form>
    </div>
  );
}
