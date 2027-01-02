"use client";

import { useState } from "react";
import { Check, Mail, RotateCcw } from "lucide-react";
import type { ContactReply } from "@/lib/contact/reply";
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
  reply: ContactReply | null;
  needs_team: string | null;
};

const fmt = (d: string) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(d));

export function MessagesList({ initial }: { initial: Row[] }) {
  const [rows, setRows] = useState(initial);
  const [all, setAll] = useState(false);

  async function toggle(row: Row) {
    const supabase = createClient();
    if (!supabase) return;
    const handled_at = row.handled_at ? null : new Date().toISOString();
    const { error } = await supabase.from("contact_messages").update({ handled_at }).eq("id", row.id);
    if (!error) setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, handled_at } : r)));
  }

  if (!rows.length) return <p className="mt-8 font-body text-[14px] text-ink-faint">Aucun message pour l&apos;instant.</p>;

  const shown = all ? rows : rows.filter((r) => !r.handled_at);

  return (
    <>
    <div className="mt-5 flex gap-2">
      {[false, true].map((v) => (
        <button key={String(v)} type="button" aria-pressed={all === v} onClick={() => setAll(v)} className={`rounded-full border px-4 py-2 font-body text-[13px] ${all === v ? "border-accent bg-accent/15 text-ink" : "border-ink/15 text-ink-muted"}`}>{v ? `Tous (${rows.length})` : `Pour toi (${rows.filter((r) => !r.handled_at).length})`}</button>
      ))}
    </div>
    {!shown.length && <p className="mt-6 font-body text-[14px] text-ink-muted">Rien pour toi : l&apos;assistant a répondu à tout le monde.</p>}
    <ul className="mt-5 flex flex-col gap-3">
      {shown.map((r) => (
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
          {r.needs_team && <p className="mt-2 rounded-[10px] bg-amber-300/10 px-3 py-2 font-body text-[13.5px] text-amber-300">À faire : {r.needs_team}</p>}
          {r.reply && (
            <details className="mt-2 rounded-[10px] border border-ink/10 px-3 py-2">
              <summary className="cursor-pointer font-body text-[13px] text-accent-light">Réponse de l&apos;assistant : {r.reply.title}</summary>
              <p className="mt-1.5 whitespace-pre-line font-body text-[13.5px] text-ink-muted">{r.reply.body}</p>
              {r.reply.steps.map((s, i) => <p key={s.title} className="mt-1 font-body text-[13.5px] text-ink-muted">{i + 1}. <b className="text-ink">{s.title}</b> {s.text}</p>)}
            </details>
          )}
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
    </>
  );
}
