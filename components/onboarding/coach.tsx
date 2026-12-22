"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

// Max, the onboarding coach: a face and a voice for the big moments, as
// notification banners at the top of the screen and in the coach chat.
// His photo goes in /public/brand/max.jpg; until then, an "M" avatar.

export const COACH = { name: "Max", avatar: "/brand/max.jpg" };

export function CoachAvatar({ size = 44 }: { size?: number }) {
  const [broken, setBroken] = useState(false);
  return broken ? (
    <span
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent-light to-accent-deep font-display text-[18px] font-semibold text-white"
    >
      M
    </span>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={COACH.avatar} alt={COACH.name} width={size} height={size} onError={() => setBroken(true)} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  );
}

const EVENT = "sf-coach-toast";

/** Shows a banner from Max for a few seconds. */
export function coachSays(text: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: text }));
}

export function CoachToast() {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let timer: number | undefined;
    const show = (e: Event) => {
      setText((e as CustomEvent<string>).detail);
      // A short buzz, like a real notification (Android; iPhones ignore it).
      try {
        navigator.vibrate?.([40, 60, 40]);
      } catch {
        // Not supported: the banner alone is enough.
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setText(null), 4500);
    };
    window.addEventListener(EVENT, show);
    return () => {
      window.removeEventListener(EVENT, show);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <AnimatePresence>
      {text && (
        <motion.div
          key={text}
          initial={{ opacity: 0, y: -40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -40 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          onClick={() => setText(null)}
          className="fixed inset-x-3 top-3 z-[90] mx-auto flex max-w-[460px] cursor-pointer items-center gap-3 rounded-[22px] border border-ink/12 bg-canvas-raised/95 p-3.5 shadow-[0_18px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl"
          role="status"
        >
          <CoachAvatar size={44} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-body text-[14px] font-semibold text-ink">{COACH.name}</p>
              <p className="font-body text-[11.5px] text-ink-faint">maintenant</p>
            </div>
            <p className="font-body text-[14px] leading-snug text-ink">{text}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** What Max says when a step opens. {name} becomes the first name, or disappears. */
export const COACH_MOMENTS: Record<string, string> = {
  trust: "Salut, moi c'est Max, ton coach 👋 Je t'accompagne jusqu'à tes premiers clients.",
  almost: "Tu avances vite{name} 🔥 Continue comme ça.",
  projection: "Regarde bien ce chiffre{name} : c'est ce qu'on va aller chercher ensemble.",
  account: "Plus qu'une étape pour sauvegarder ton plan 💪",
  idea: "Ton idée est prête{name}. Je l'ai choisie pour toi 🎯",
  coachChat: "Bravo{name}, c'est signé ✍️ À partir de maintenant, on avance ensemble.",
  guarantee: "Tu y es presque. Encore une dernière étape et ton plan sera prêt 💪",
  plans: "Ta feuille de route est prête{name}. Elle n'attend plus que toi pour commencer 🔥",
};
