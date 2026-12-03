"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Under an Instagram reel on the creator's page: type its current views. */
export function InstagramViewsForm({ token, videoId, current }: { token: string; videoId: string; current: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [views, setViews] = useState(current > 0 ? String(current) : "");
  const [state, setState] = useState<"idle" | "saving" | string>("idle");

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-1 rounded-full bg-accent px-3 py-1.5 font-body text-[12.5px] font-semibold text-canvas"
      >
        Mettre à jour mes vues Instagram
      </button>
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setState("saving");
    const res = await fetch("/api/creators/instagram-views", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, videoId, views }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) return setState(data?.error ?? "Enregistrement impossible, réessaie.");
    setState("idle");
    setOpen(false);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-1.5 flex flex-col gap-1.5">
      <div className="flex gap-2">
        <input
          value={views}
          onChange={(e) => setViews(e.target.value)}
          inputMode="decimal"
          placeholder="Vues du reel (ex. 1 200 ou 1,2k)"
          autoFocus
          className="h-10 min-w-0 flex-1 rounded-lg border border-ink/12 bg-accent/5 px-3 font-body text-[14px] text-ink outline-none placeholder:text-ink-faint focus:border-accent/60"
        />
        <button
          type="submit"
          disabled={state === "saving" || !views.trim()}
          className="h-10 rounded-lg bg-ink px-4 font-body text-[13px] font-semibold text-canvas disabled:opacity-40"
        >
          Enregistrer
        </button>
      </div>
      <p className="font-body text-[11.5px] leading-snug text-ink-faint">
        Le nombre de vues affiché sous ton reel sur Instagram. Garde une capture : on peut te la demander pour vérifier.
      </p>
      {state !== "idle" && state !== "saving" && <p className="font-body text-[12px] text-red-400">{state}</p>}
    </form>
  );
}
