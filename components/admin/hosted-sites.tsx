"use client";

import { useState } from "react";

export type HostedRow = { id: string; url: string; email: string; publishedAt: string; suspended: boolean };

/** Every site members host with us, and the switch to take one down. */
export function HostedSites({ rows }: { rows: HostedRow[] }) {
  const [off, setOff] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  if (!rows.length) return null;

  async function flip(id: string, next: boolean) {
    setBusy(id);
    const res = await fetch("/api/admin/hebergement", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, off: next }) }).catch(() => null);
    setFailed(!res?.ok);
    if (res?.ok) setOff((all) => ({ ...all, [id]: next }));
    setBusy(null);
  }

  return (
    <section className="rounded-[20px] border border-ink/10 bg-ink/[0.02] p-5">
      <h2 className="font-display text-[18px] font-semibold text-ink">Sites hébergés ({rows.length})</h2>
      <ul className="mt-3 divide-y divide-ink/8">
        {rows.map((r) => {
          const down = off[r.id] ?? r.suspended;
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 py-3">
              <span className="min-w-0 flex-1 basis-60">
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="break-all font-body text-[14.5px] font-semibold text-ink hover:underline">{r.url.replace("https://", "")}</a>
                <span className="block break-words font-body text-[13px] text-ink-muted">{r.email} · {new Date(r.publishedAt).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}</span>
              </span>
              <button type="button" disabled={busy === r.id} onClick={() => flip(r.id, !down)} className="rounded-full border border-ink/15 px-4 py-2 font-body text-[13px] text-ink disabled:opacity-50">{down ? "Remettre en ligne" : "Couper"}</button>
            </li>
          );
        })}
      </ul>
      {failed && <p role="alert" className="mt-2 font-body text-[13px] text-red-400">Ça n&apos;a pas marché, réessaie.</p>}
    </section>
  );
}
