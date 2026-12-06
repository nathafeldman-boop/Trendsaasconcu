"use client";

import { useRouter } from "next/navigation";

export function RefundActions({ id, status, stripeCustomer }: { id: string; status: string; stripeCustomer: string | null }) {
  const router = useRouter();
  async function set(next: string) {
    const note = next === "refused" ? window.prompt("Raison du refus :", "") : null;
    if (next === "refused" && note === null) return;
    await fetch("/api/admin/refunds", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, status: next, note }) });
    router.refresh();
  }
  return (
    <div className="mt-3 flex flex-wrap gap-2 text-[13px]">
      {stripeCustomer && (
        <a href={`https://dashboard.stripe.com/customers/${stripeCustomer}`} target="_blank" rel="noreferrer" className="rounded-full border border-ink/15 px-3 py-1.5 text-ink">
          Ouvrir dans Stripe
        </a>
      )}
      {status !== "refunded" && (
        <button type="button" onClick={() => set("refunded")} className="rounded-full bg-emerald-500 px-3 py-1.5 font-semibold text-canvas">
          Marquer remboursé
        </button>
      )}
      {status !== "refused" && (
        <button type="button" onClick={() => set("refused")} className="rounded-full border border-ink/15 px-3 py-1.5 text-ink-muted">
          Refuser
        </button>
      )}
    </div>
  );
}
