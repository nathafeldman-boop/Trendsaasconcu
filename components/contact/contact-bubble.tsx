"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { track } from "@/lib/analytics/track";

// "Contacte-nous" bubble, bottom right. The visitor picks the reason (the
// usual questions are listed first), adds a few words if they want, and
// the message goes to the SaaSFounder team: no email address is shown.
// It can be hidden for good with the small cross.

export type ContactContext = "onboarding" | "member";

const TOPICS: Record<ContactContext, string[]> = {
  onboarding: [
    "Le prix est un peu cher pour moi, un code promo ?",
    "Est-ce que ça marche vraiment ?",
    "Le remboursement, c'est fiable ?",
    "Le questionnaire est trop long",
    "Je bloque sur une étape",
    "Autre chose",
  ],
  member: [
    "Je veux un remboursement",
    "J'ai un problème technique",
    "Question sur mon SaaS",
    "Question sur mon abonnement",
    "Une idée pour améliorer SaaSFounder",
    "Autre chose",
  ],
};

/** What the coach can solve right away; money matters stay with the team. */
const COACH_TOPICS = ["J'ai un problème technique", "Question sur mon SaaS"];

const HIDE_KEY = "sf_contact_hidden";

function hiddenStored() {
  try {
    return localStorage.getItem(HIDE_KEY) === "1";
  } catch {
    return false;
  }
}

/** Opens the bubble from elsewhere: on phones the member area has no floating button, it covered the page. */
export const CONTACT_EVENT = "sf:contact";

export function ContactBubble({ context, signedIn = false, hasCoach = false }: { context: ContactContext; signedIn?: boolean; hasCoach?: boolean }) {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(true);
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  // Read the stored choice after mount (no localStorage during SSR).
  useEffect(() => {
    const id = window.setTimeout(() => setHidden(hiddenStored()), 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const show = () => {
      setHidden(false);
      setOpen(true);
    };
    window.addEventListener(CONTACT_EVENT, show);
    return () => window.removeEventListener(CONTACT_EVENT, show);
  }, []);

  if (hidden) return null;

  function hide() {
    try {
      localStorage.setItem(HIDE_KEY, "1");
    } catch {
      // Private mode: hidden for this visit only.
    }
    setHidden(true);
    track("contact_hidden", { context });
  }

  function close() {
    setOpen(false);
    if (state === "sent") {
      setTopic(null);
      setMessage("");
      setState("idle");
    }
  }

  async function send(chosen: string, text: string) {
    setState("sending");
    track("contact_sent", { context, topic: chosen, withText: !!text.trim() });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ context, topic: chosen, message: text, email, page: pathname }),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  const field = "w-full rounded-[12px] border border-ink/12 bg-ink/[0.04] px-3 py-2.5 font-body text-[14px] text-ink outline-none placeholder:text-ink-faint focus:border-accent/60";

  return (
    <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+84px)] right-4 z-[70] flex flex-col items-end gap-3 lg:bottom-6 lg:right-6">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="w-[min(340px,calc(100vw-32px))] rounded-[20px] border border-ink/12 bg-canvas-raised/95 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.55)] backdrop-blur-xl"
            role="dialog"
            aria-label="Contacter l'équipe SaaSFounder"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display text-[16px] font-semibold text-ink">L&apos;équipe SaaSFounder</p>
                <p className="mt-0.5 font-body text-[12.5px] text-ink-muted">On te répond en général dans la journée.</p>
              </div>
              <button type="button" onClick={close} aria-label="Fermer" className="rounded-full p-1 text-ink-faint hover:text-ink">
                <X className="size-4" />
              </button>
            </div>

            {state === "sent" ? (
              <div className="mt-4 flex flex-col items-center gap-2 py-4 text-center">
                <span className="flex size-10 items-center justify-center rounded-full bg-accent/15 text-accent">
                  <Check className="size-5" />
                </span>
                <p className="font-body text-[14px] text-ink">Message envoyé à l&apos;équipe SaaSFounder.</p>
                {!signedIn && !email && <p className="font-body text-[12px] text-ink-faint">Laisse ton email la prochaine fois pour qu&apos;on puisse te répondre.</p>}
              </div>
            ) : !topic ? (
              <ul className="mt-3 flex flex-col gap-1.5">
                {TOPICS[context].map((t) => (
                  <li key={t}>
                    <button
                      type="button"
                      onClick={() => setTopic(t)}
                      className="w-full rounded-[12px] border border-ink/10 bg-ink/[0.03] px-3 py-2.5 text-left font-body text-[13.5px] text-ink transition-colors hover:border-accent/50 hover:bg-accent/[0.06]"
                    >
                      {t}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-3 flex flex-col gap-2.5">
                <p className="rounded-[10px] bg-accent/10 px-3 py-2 font-body text-[13px] text-accent-light">{topic}</p>
                {hasCoach && COACH_TOPICS.includes(topic) && (
                  <Link
                    href={message.trim() ? `/espace/coach?q=${encodeURIComponent(message.trim().slice(0, 600))}` : "/espace/coach"}
                    onClick={close}
                    className="flex items-center gap-2 rounded-[12px] border border-accent/40 px-3 py-2.5 font-body text-[13.5px] font-semibold text-ink hover:bg-accent/10"
                  >
                    <Sparkles className="size-4 shrink-0 text-accent-light" /> Demande d&apos;abord au coach IA, il répond tout de suite
                  </Link>
                )}
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
                  rows={3}
                  placeholder="Ajoute un mot si tu veux (facultatif)"
                  className={`${field} resize-none`}
                />
                {!signedIn && (
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value.slice(0, 200))}
                    placeholder="Ton email pour qu'on te réponde (facultatif)"
                    className={field}
                  />
                )}
                {state === "error" && <p className="font-body text-[12.5px] text-red-400">Ça n&apos;est pas parti, réessaie dans un instant.</p>}
                <div className="flex items-center justify-between gap-2">
                  <button type="button" onClick={() => setTopic(null)} className="font-body text-[13px] text-ink-muted hover:text-ink">
                    Retour
                  </button>
                  <button
                    type="button"
                    disabled={state === "sending"}
                    onClick={() => void send(topic, message)}
                    className="flex items-center gap-2 rounded-full bg-accent px-4 py-2 font-body text-[14px] font-semibold text-white disabled:opacity-60"
                  >
                    {state === "sending" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                    Envoyer
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className={context === "member" ? "group relative max-lg:hidden" : "group relative"}>
        {!open && (
          <button
            type="button"
            onClick={hide}
            aria-label="Masquer le bouton contact"
            className="absolute -left-2 -top-2 z-10 flex size-5 items-center justify-center rounded-full border border-ink/15 bg-canvas text-ink-faint opacity-80 hover:text-ink"
          >
            <X className="size-3" />
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setOpen((o) => !o);
            if (!open) track("contact_opened", { context });
          }}
          aria-label="Contacte-nous"
          className="flex size-12 items-center justify-center gap-2 rounded-full bg-accent font-body text-[14px] font-semibold text-white shadow-[0_12px_32px_-8px_rgba(74,116,201,0.9)] transition-transform hover:scale-105 sm:w-auto sm:px-4"
        >
          <MessageCircle className="size-5" />
          {/* Small laptops: the icon alone, or the label covers the page's button. */}
          <span className="hidden sm:inline lg:max-[1499px]:hidden">Contacte-nous</span>
        </button>
      </div>
    </div>
  );
}
