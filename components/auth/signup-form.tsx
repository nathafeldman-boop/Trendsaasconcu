"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff } from "lucide-react";
import { GoButton } from "@/components/onboarding/go-button";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { translateAuthError } from "@/lib/supabase/auth-error";
import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { track } from "@/lib/analytics/track";
import { checkoutExtras } from "@/lib/checkout-choices";

const SIGNUP_ERRORS: Record<string, string> = {
  exists: "Ce compte existe déjà. Connecte-toi plutôt.",
  weak_password: "Mot de passe trop court : 6 caractères minimum.",
  invalid_email: "Cet email n'a pas l'air valide. Vérifie-le.",
  rate_limited: "Trop de tentatives en peu de temps. Réessaie dans quelques minutes.",
};

/** `bare`: the questionnaire's version, fields without titles and "Continuer". */
export function SignupForm({ onSuccess, bare = false }: { onSuccess?: () => void; bare?: boolean }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const plan = searchParams.get("plan");
  const offer = searchParams.get("offer") === "exit" ? "exit" : undefined;
  const next = searchParams.get("next");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const supabase = createClient();

  // Arriving from a pricing card (?plan=) skips the wizard entirely and goes
  // straight to Stripe checkout — that's the whole point of picking a plan
  // first. Arriving with ?next= (e.g. the access-code page) returns there
  // instead. Otherwise, a brand-new account starts the onboarding wizard.
  async function complete() {
    if (onSuccess) {
      setLoading(false);
      onSuccess();
      return;
    }
    if (plan) {
      track("checkout_clicked", { plan, from: "signup" });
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
    // before this signup, and router.refresh() alone only clears the
    // cache for the current route, not others already visited in this tab.
    window.location.assign(next || "/commencer");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!supabase) {
      // No Supabase project wired in yet — keep the flow moving.
      complete();
      return;
    }

    const form = new FormData(event.currentTarget);
    const firstName = String(form.get("firstName") ?? "");
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");

    setLoading(true);
    let navigating = false;
    try {
      // Created server-side, already confirmed: no verification email.
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, email, password }),
      });
      if (!res.ok) {
        const result = await res.json().catch(() => ({}));
        // Already has an account (came back, or tried before): just sign them
        // in with what they typed instead of stopping them here.
        if (result.error === "exists") {
          const { error: again } = await supabase.auth.signInWithPassword({ email, password });
          if (!again) {
            track("login", { method: "email", from: "signup" });
            navigating = true;
            await complete();
            return;
          }
        }
        setError(SIGNUP_ERRORS[result.error as string] ?? "Impossible de créer ton compte pour l'instant. Réessaie dans un instant.");
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setError(translateAuthError(signInError));
        return;
      }
      track("signup_completed", { method: "email", plan });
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
      {/* With the redirect flow, Google brings wizard users back to
          /commencer, which skips its signup step once they're signed in. */}
      <GoogleSignIn next={onSuccess ? "/commencer" : plan ? "/tarifs" : next || "/commencer"} onSignedIn={complete} />
      {/* method="post": a tap before the page has loaded must never put the password in the URL. */}
      <form method="post" onSubmit={handleSubmit} className="flex flex-col gap-5">
        {bare ? (
          <div className="flex flex-col gap-3.5">
            <Input label="Ton email" hideLabel name="email" type="email" placeholder="camille@exemple.fr" autoComplete="email" required />
            <div className="relative">
              <Input
                label="Un mot de passe"
                hideLabel
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Un mot de passe, 6 caractères minimum"
                autoComplete="new-password"
                minLength={6}
                required
                className="w-full pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-ink-faint hover:text-ink"
              >
                {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
              </button>
            </div>
          </div>
        ) : (
          <>
            <Input label="Ton email" name="email" type="email" placeholder="camille@exemple.fr" autoComplete="email" required />
            <div>
              <Input
                label="Un mot de passe"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="6 caractères minimum"
                autoComplete="new-password"
                minLength={6}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="mt-2 font-body text-[12.5px] text-ink-muted underline underline-offset-2 hover:text-ink"
              >
                {showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              </button>
            </div>

            <p className="font-body text-[13px] leading-relaxed text-ink-faint">
              Gratuit, sans carte bancaire. Ton email sert uniquement à te renvoyer ton idée et ton plan.
            </p>
          </>
        )}

        {error && (
          <p className="font-body text-[13px] leading-relaxed text-red-400">
            {error}
            {error.startsWith("Ce compte existe déjà") && (
              <>
                {" "}
                <a
                  href={plan ? `/connexion?plan=${plan}` : next ? `/connexion?next=${next}` : "/connexion"}
                  className="underline underline-offset-2 hover:text-red-300"
                >
                  Se connecter
                </a>
              </>
            )}
          </p>
        )}

        {bare ? (
          <GoButton type="submit" disabled={loading} className="w-full">
            {loading ? "Création en cours..." : "Continuer"}
          </GoButton>
        ) : (
          <Button type="submit" showArrow={false} disabled={loading} className="mt-1 w-full">
            {loading ? "Création en cours..." : "Créer mon compte"}
          </Button>
        )}

        <p className="text-center font-body text-[12px] leading-relaxed text-ink-faint">
          En créant ton compte, tu acceptes nos{" "}
          <a href="/conditions" className="underline underline-offset-2 hover:text-ink-muted">
            conditions générales de vente
          </a>{" "}
          et notre{" "}
          <a href="/confidentialite" className="underline underline-offset-2 hover:text-ink-muted">
            politique de confidentialité
          </a>
          .
        </p>
      </form>
    </div>
  );
}
