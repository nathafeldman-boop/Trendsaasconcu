"use client";

import { motion, useReducedMotion } from "framer-motion";

export function AmbientGlow() {
  const reduceMotion = useReducedMotion();

  return (
    <>
      {/* Showroom lighting pooling in from the top of the page, with a hint
          of cyan. Never taller than the screen, or short pages would scroll for nothing. Absolute, not fixed: it belongs to the top of the document
          and scrolls away with it. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-50 h-[900px] max-h-screen bg-[radial-gradient(90%_45%_at_18%_-8%,rgba(255,255,255,0.09),transparent_62%),radial-gradient(80%_40%_at_88%_0%,rgba(43,255,255,0.07),transparent_58%),radial-gradient(100%_40%_at_50%_-12%,rgba(255,255,255,0.07),transparent_64%)]"
      />
      <div className="pointer-events-none fixed inset-0 -z-50 overflow-hidden" aria-hidden>
        <motion.div
          className="absolute -left-56 top-1/3 size-[560px] rounded-full bg-accent-deep/[0.06] blur-[140px]"
          animate={reduceMotion ? undefined : { x: [0, 70, 0], y: [0, 50, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -right-48 top-2/3 size-[480px] rounded-full bg-white/[0.035] blur-[140px]"
          animate={reduceMotion ? undefined : { x: [0, -60, 0], y: [0, 40, 0] }}
          transition={{ duration: 26, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
        />
      </div>
    </>
  );
}
