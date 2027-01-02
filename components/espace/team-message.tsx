"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, MessageCircle, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AssistantReply, type Sent } from "@/components/contact/assistant-reply";
import { track } from "@/lib/analytics/track";

export type TeamMessageData = {
  id: string;
  title: string;
  body: string;
  from_assistant?: boolean;
  steps: { title: string; text: string; href?: string; cta?: string }[];
};

/** A message the team wrote to this member: stays at the top until they close it, and they can answer. */
export function TeamMessage({ message }: { message: TeamMessageData }) {
  const [closed, setClosed] = useState(false);
  const [answer, setAnswer] = useState("");
  const [sent, setSent] = useState<Sent>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  if (closed) return null;

  function close() {
    setClosed(true);
    track("team_message_closed");
    void createClient()?.from("member_messages").update({ read_at: new Date().toISOString() }).eq("id", message.id).then();
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!answer.trim()) return;
    setState("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ context: "member", topic: "Réponse à ton message", message: answer, page: window.location.pathname }),
      });
      if (res.ok) setSent(await res.json());
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  return (
    <section aria-label="Message de l'équipe" className="mx-auto max-w-[940px] px-4 pt-2 sm:px-8 sm:pt-8 lg:px-12">
      <div className="rounded-[26px] border border-accent/45 bg-accent/[0.09] p-5 sm:p-8">
        <p className="flex items-center gap-2 font-body text-[14px] font-medium text-accent-light">
          <MessageCircle className="size-4" /> {message.from_assistant ? "Réponse de l'assistant SaaSFounder" : "Message de Nathanaël"}
        </p>
        <h2 className="mt-2 font-display text-[24px] font-semibold leading-tight text-ink">{message.title}</h2>
        <p className="mt-2 whitespace-pre-line font-body text-[15px] leading-relaxed text-ink-muted">{message.body}</p>

        {message.steps.length > 0 && (
          <ol className="mt-5 flex flex-col gap-4">
            {message.steps.map((s, i) => (
              <li key={s.title} className="flex gap-3.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent font-display text-[15px] font-semibold text-white">{i + 1}</span>
                <div className="min-w-0 pt-0.5">
                  <p className="font-display text-[17px] font-semibold leading-snug text-ink">{s.title}</p>
                  <p className="mt-1 font-body text-[14.5px] leading-relaxed text-ink-muted">{s.text}</p>
                  {s.href && (
                    <Link href={s.href} className="mt-1.5 inline-flex items-center gap-1.5 py-1 font-body text-[14.5px] font-semibold text-accent-light underline-offset-4 hover:underline">
                      {s.cta ?? "Y aller"} <ArrowRight className="size-4" />
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}

        {state === "sent" ? (
          <div className="mt-6 rounded-[18px] border border-ink/12 bg-canvas/50 p-4"><AssistantReply sent={sent} /></div>
        ) : (
          <form onSubmit={send} className="mt-6 flex items-center gap-2 rounded-[16px] border border-ink/15 bg-canvas/50 py-1.5 pl-4 pr-1.5 focus-within:border-accent/60">
            <input
              value={answer}
              onChange={(e) => setAnswer(e.target.value.slice(0, 2000))}
              aria-label="Ta réponse"
              placeholder="Une question ? Écris-la ici"
              className="h-10 min-w-0 flex-1 bg-transparent font-body text-[16px] text-ink outline-none placeholder:text-ink-faint"
            />
            <button type="submit" disabled={state === "sending" || !answer.trim()} aria-label="Envoyer" className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-accent text-white disabled:opacity-40">
              {state === "sending" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            </button>
          </form>
        )}
        {state === "error" && <p role="alert" className="mt-2 font-body text-[13.5px] text-red-400">Ça n&apos;est pas parti, réessaie dans un instant.</p>}
        <button type="button" onClick={close} className="mt-4 py-1 font-body text-[14px] text-ink-muted underline-offset-4 hover:text-ink hover:underline">
          C&apos;est bon, j&apos;ai compris
        </button>
      </div>
    </section>
  );
}
