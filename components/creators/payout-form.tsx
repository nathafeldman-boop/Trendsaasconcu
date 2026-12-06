"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** On the creator's page: add (or change) the PayPal e-mail they are paid on. */
export function PayoutForm({ token, initialDetails }: { token: string; initialMethod?: string; initialDetails: string }) {
  const router = useRouter();
  const [details, setDetails] = useState(initialDetails);
  const [state, setState] = useState<"idle" | "saving" | "saved" | string>("idle");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setState("saving");
    const res = await fetch("/api/creators/payout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, method: "paypal", details }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) return setState(data?.error ?? "Enregistrement impossible, réessaie.");
    setState("saved");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <input
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        type="email"
        inputMode="email"
        autoCapitalize="none"
        placeholder="ton e-mail PayPal"
        required
        maxLength={120}
        className="h-[52px] rounded-lg border border-ink/12 bg-accent/5 px-4 font-body text-[15px] text-ink outline-none placeholder:text-ink-faint focus:border-accent/60"
      />
      {state !== "idle" && state !== "saving" && (
        <p className={cn("font-body text-[13px]", state === "saved" ? "text-success" : "text-red-400")}>
          {state === "saved" ? "Enregistré." : state}
        </p>
      )}
      <Button type="submit" showArrow={false} disabled={!details.includes("@") || state === "saving"} className="w-full">
        {state === "saving" ? "Enregistrement…" : "Enregistrer mon PayPal"}
      </Button>
    </form>
  );
}
