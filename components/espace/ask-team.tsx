"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { AssistantReply, type Sent } from "@/components/contact/assistant-reply";
import { track } from "@/lib/analytics/track";

/** In place of the coach for plans without it: the question goes to the team (admin Messages) instead of hitting a wall. */
export function AskTeam({ question, compact = false }: { question: string; compact?: boolean }) {
  // « Voici ce qui s'affiche : » is for them to finish, so it never leaves half written.
  const unfinished = /:\s*$/.test(question);
  const [text, setText] = useState(unfinished ? "" : question);
  const [sent, setSent] = useState<Sent>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim() || state === "sending") return;
    setState("sending");
    const topic = "Question sur mon SaaS";
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ context: "member", topic, message: unfinished ? `${question.trim()} ${text.trim()}` : text.trim(), page: "/espace/coach" }),
      });
      if (res.ok) track("contact_sent", { context: "member", topic, withText: true });
      if (res.ok) setSent(await res.json());
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  return (
    <section className={compact ? "px-5 pt-5 sm:px-8" : "mx-auto max-w-[560px] px-5 pt-10 sm:px-8 sm:pt-16"}>
      {compact ? (
        <h2 className="font-display text-[20px] font-semibold leading-tight text-ink">Ou écris-nous</h2>
      ) : (
        <h1 className="font-display text-[28px] font-semibold leading-tight text-ink">Un problème ? Écris-nous</h1>
      )}
      {unfinished && <p className="mt-4 rounded-[14px] border-l-2 border-accent bg-accent/[0.07] px-4 py-3 font-body text-[15px] text-ink">{question.trim()}</p>}
      <p className="mt-2 font-body text-[15px] leading-relaxed text-ink-muted">Dis-nous sur quel écran tu bloques et ce qui s&apos;affiche. La réponse arrive en quelques secondes.</p>
      {state === "sent" ? (
        <div className="mt-6 rounded-[20px] border border-accent/40 bg-accent/[0.07] p-5">
          <AssistantReply sent={sent} />
          <button type="button" onClick={() => { setText(""); setState("idle"); }} className="mt-2 min-h-10 font-body text-[14.5px] font-semibold text-accent-light">Poser une autre question</button>
        </div>
      ) : (
        <form onSubmit={send} className="mt-5 flex flex-col gap-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 2000))}
            rows={5}
            aria-label="Ton problème"
            placeholder={unfinished ? "Écris ici ce que tu vois à l'écran" : "Ex : je suis sur Vercel, il me demande un nom d'équipe"}
            className="w-full resize-none rounded-[16px] border border-ink/15 bg-ink/[0.04] px-4 py-3 font-body text-[16px] leading-relaxed text-ink outline-none placeholder:text-ink-faint focus:border-accent/60"
          />
          {state === "error" && <p role="alert" className="font-body text-[14px] text-red-400">Ça n&apos;est pas parti, réessaie dans un instant.</p>}
          <button type="submit" disabled={!text.trim() || state === "sending"} className="flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-6 font-body text-[15px] font-semibold text-white disabled:opacity-40">
            {state === "sending" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} {state === "sending" ? "On te répond…" : "Envoyer"}
          </button>
        </form>
      )}
    </section>
  );
}
