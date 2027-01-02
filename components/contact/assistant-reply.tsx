"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import type { ContactReply } from "@/lib/contact/reply";
import { track } from "@/lib/analytics/track";

/** What /api/contact answers: the assistant's reply when it came in time. */
export type Sent = { id?: string; reply?: ContactReply | null };

/** The assistant's answer, right where the message was written. */
export function AssistantReply({ sent, signedIn = true, onLeave }: { sent: Sent; signedIn?: boolean; onLeave?: () => void }) {
  const [asked, setAsked] = useState<"no" | "yes" | "error">("no");
  const reply = sent.reply;
  if (!reply)
    return (
      <p role="status" className="flex items-start gap-2 font-body text-[15px] leading-relaxed text-ink">
        <Check className="mt-0.5 size-5 shrink-0 text-success" strokeWidth={3} /> Bien reçu. {signedIn ? "La réponse s'affichera dans ton espace." : "On le lit."}
      </p>
    );

  async function toTeam() {
    track("contact_to_team");
    const res = await fetch("/api/contact/equipe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: sent.id }) }).catch(() => null);
    setAsked(res?.ok ? "yes" : "error");
  }

  return (
    <div role="status" className="text-left">
      <p className="flex items-center gap-1.5 font-body text-[13px] font-medium text-accent-light"><Sparkles className="size-4" /> Réponse de l&apos;assistant SaaSFounder</p>
      <p className="mt-2 font-display text-[18px] font-semibold leading-snug text-ink">{reply.title}</p>
      <p className="mt-1.5 whitespace-pre-line font-body text-[15px] leading-relaxed text-ink-muted">{reply.body}</p>
      {reply.steps.length > 0 && (
        <ol className="mt-4 flex flex-col gap-3.5">
          {reply.steps.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent font-display text-[14px] font-semibold text-white">{i + 1}</span>
              <div className="min-w-0">
                <p className="font-body text-[15px] font-semibold leading-snug text-ink">{s.title}</p>
                <p className="mt-0.5 font-body text-[14.5px] leading-relaxed text-ink-muted">{s.text}</p>
                {s.href && <Link href={s.href} onClick={onLeave} className="inline-flex items-center gap-1.5 py-1.5 font-body text-[14.5px] font-semibold text-accent-light underline-offset-4 hover:underline">{s.cta} <ArrowRight className="size-4" /></Link>}
              </div>
            </li>
          ))}
        </ol>
      )}
      {asked === "yes" || reply.team ? (
        <p className="mt-4 font-body text-[14px] text-ink-muted">Ton message est aussi chez l&apos;équipe.</p>
      ) : (
        sent.id && reply.category !== "remboursement" && <button type="button" onClick={toTeam} className="mt-3 min-h-10 font-body text-[14px] text-ink-muted underline underline-offset-4 hover:text-ink">Ça ne m&apos;aide pas, montrer à l&apos;équipe</button>
      )}
      {asked === "error" && <p role="alert" className="font-body text-[14px] text-red-400">Ça n&apos;est pas parti, réessaie.</p>}
    </div>
  );
}
