"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function CreatorSignupForm() {
  const router = useRouter();
  const [consent, setConsent] = useState(false);
  const [disclosure, setDisclosure] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setLoading(true);
    setError(null);
    const res = await fetch("/api/creators/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        tiktok: form.get("tiktok"),
        instagram: form.get("instagram"),
        phone: form.get("phone"),
        email: form.get("email"),
        payoutMethod: String(form.get("payoutDetails") ?? "").trim() ? "paypal" : "",
        payoutDetails: String(form.get("payoutDetails") ?? "").trim(),
        consent,
        disclosure,
      }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok || !data?.token) {
      setError(data?.error ?? "Inscription impossible, réessaie.");
      setLoading(false);
      return;
    }
    router.push(`/createurs/${data.token}?bienvenue=1`);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Input label="Ton prénom et nom" name="name" autoComplete="name" required maxLength={80} />
      <Input label="Ton @ TikTok" name="tiktok" placeholder="@toncompte" autoCapitalize="none" autoCorrect="off" required maxLength={40} />
      <Input label="Ton @ Instagram (facultatif)" name="instagram" placeholder="@toncompte" autoCapitalize="none" autoCorrect="off" maxLength={40} />
      <Input label="Ton email (pour tes rappels de série)" name="email" type="email" autoComplete="email" placeholder="toi@exemple.fr" required maxLength={200} />
      <Input label="Ton numéro (WhatsApp)" name="phone" type="tel" autoComplete="tel" placeholder="06 12 34 56 78" required maxLength={30} />

      <Input
        label="Ton e-mail PayPal (on paie uniquement par PayPal)"
        name="payoutDetails"
        type="email"
        autoCapitalize="none"
        placeholder="ton e-mail PayPal"
        maxLength={120}
      />
      <p className="-mt-3 font-body text-[12.5px] text-ink-faint">Pas encore de PayPal ? Laisse vide : tu pourras l&apos;ajouter plus tard sur ta page.</p>

      <label className="flex items-start gap-3 font-body text-[13px] leading-relaxed text-ink-muted">
        <input type="checkbox" checked={disclosure} onChange={(e) => setDisclosure(e.target.checked)} className="mt-1 size-4 accent-[var(--color-accent)]" />
        J&apos;indique « Collaboration commerciale » (ou #pub) sur chaque vidéo qui parle de SaaSFounder, comme la loi l&apos;impose.
      </label>
      <label className="flex items-start gap-3 font-body text-[13px] leading-relaxed text-ink-muted">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-4 accent-[var(--color-accent)]" />
        J&apos;accepte que SaaSFounder garde ces informations pour me contacter et me payer.
      </label>

      {error && <p className="font-body text-[13px] text-red-400">{error}</p>}
      <Button type="submit" showArrow={false} disabled={loading || !consent || !disclosure} className="w-full">
        {loading ? "Inscription…" : "Je m'inscris"}
      </Button>
    </form>
  );
}
