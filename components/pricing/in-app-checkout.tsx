"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { loadStripe } from "@stripe/stripe-js";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { ShieldCheck, X } from "lucide-react";

// Stripe Checkout inside the app: a dark window over the paywall (half the
// screen on a computer, phone-shaped; full screen on a phone), so they see
// they are still in SaaSFounder while they pay.

const KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
let stripePromise: ReturnType<typeof loadStripe> | null = null;

/**
 * Off: the team chose the normal Stripe page (redirect). Set IN_APP to true to
 * bring the in-app window back (it also needs the publishable key).
 */
const IN_APP = false;
export const inAppCheckoutReady = IN_APP && Boolean(KEY);

export function InAppCheckout({ clientSecret, onClose }: { clientSecret: string; onClose: () => void }) {
  const stripe = useMemo(() => {
    if (!KEY) return null;
    stripePromise ??= loadStripe(KEY);
    return stripePromise;
  }, []);
  if (!stripe) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[400] flex items-stretch justify-center bg-black/55 backdrop-blur-[3px] sm:items-center sm:p-6"
    >
      <motion.div
        initial={{ y: 40, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#0a0a0a] text-white shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)] sm:h-[min(92dvh,860px)] sm:max-w-[480px] sm:rounded-[32px] sm:border sm:border-white/10"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
          <span className="font-display text-[19px] font-bold tracking-[-0.03em]">SaaSFounder</span>
          <button type="button" onClick={onClose} aria-label="Fermer" className="flex size-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/15">
            <X className="size-4" />
          </button>
        </div>
        <div className="flex shrink-0 items-center gap-2.5 bg-[#052e16] px-5 py-3 text-[13.5px] text-[#bbf7d0]">
          <ShieldCheck className="size-4 shrink-0" />
          <span>
            <strong className="text-white">Satisfait ou remboursé 48 h</strong> : pas de résultat, tu es remboursé en totalité.
          </span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-1 py-3">
          <EmbeddedCheckoutProvider stripe={stripe} options={{ clientSecret }}>
            <EmbeddedCheckout />
          </EmbeddedCheckoutProvider>
        </div>
      </motion.div>
    </motion.div>
  );
}
