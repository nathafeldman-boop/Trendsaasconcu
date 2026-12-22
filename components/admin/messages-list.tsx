"use client";

import { useState } from "react";
import { Check, Mail, RotateCcw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Row = {
  id: string;
  created_at: string;
  context: string;
  topic: string;
  message: string | null;
  email: string | null;
  page: string | null;
  handled_at: string | null;
};

const fmt = (d: string) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(d));

export function MessagesList({ initial }: { initial: Row[] }) {
  const [rows, setRows] = useState(initial);

  async function toggle(row: Row) {
    const supabase = createClient();
    if (!supabase) return;
    const handled_at = row.handled_at ? null : new Date().toISOString();
    const { error } = await supabase.from("contact_messages").update({ handled_at }).eq("id", row.id);
    if (!error) setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, handled_at } : r)));
  }

  if (!rows.length) return <p className="mt-8 font-body text-[14px] text-ink-faint">Aucun message pour l&apos;instant.</p>;

  return (
    <ul className="mt-6 flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.id} className={`rounded-[16px] border p-4 ${r.handled_at ? "border-ink/8 opacity-60" : "border-accent/30 bg-raised"}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
              {r.context === "onboarding" ? "Prospect · onboarding" : "Client · espace"} · {fmt(r.created_at)}
            </span>
            <button type="button" onClick={() => void toggle(r)} className="inline-flex items-center gap-1 rounded-full border border-ink/15 px-3 py-1 font-body text-[12px] text-ink">
              {r.handled_at ? <RotateCcw className="size-3.5" /> : <Check className="size-3.5" />}
              {r.handled_at ? "Rouvrir" : "Traité"}
            </button>
          </div>
          <p className="mt-2 font-body text-[15px] font-semibold text-ink">{r.topic}</p>
          {r.message && <p className="mt-1 whitespace-pre-wrap font-body text-[14px] text-ink-muted">{r.message}</p>}
          <p className="mt-2 flex flex-wrap items-center gap-3 font-body text-[12.5px] text-ink-faint">
            {r.email ? (
              <a href={`mailto:${r.email}?subject=${encodeURIComponent(`Re : ${r.topic}`)}`} className="inline-flex items-center gap-1 text-accent-light hover:underline">
                <Mail className="size-3.5" /> {r.email}
              </a>
            ) : (
              <span>Pas d&apos;email laissé</span>
            )}
            {r.page && <span>{r.page}</span>}
          </p>
        </li>
      ))}
    </ul>
  );
}
