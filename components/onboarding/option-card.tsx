"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** An answer: a square box on the left, the label, and the reaction under it once picked. */
export function OptionCard({
  label,
  detail,
  note,
  selected,
  multi = false,
  dashed = false,
  index = 0,
  onClick,
}: {
  label: string;
  detail?: string;
  note?: string;
  selected: boolean;
  /** Several answers allowed: a smaller box. */
  multi?: boolean;
  /** "Ma réponse n'est pas dans la liste". */
  dashed?: boolean;
  index?: number;
  onClick: () => void;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.08 + index * 0.05 }}>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        className={cn(
          "flex w-full items-center gap-[13px] rounded-[11px] border px-4 text-left transition-[border-color,background-color,box-shadow,transform] duration-150 active:scale-[0.985]",
          multi ? "min-h-[52px] py-3" : "min-h-[62px] py-[13px]",
          dashed && "border-dashed",
          selected
            ? "border-accent/55 bg-gradient-to-b from-accent/[0.14] to-accent/[0.05] shadow-[0_0_0_1px_rgba(174,185,204,0.2),0_16px_40px_-22px_rgba(174,185,204,0.26)]"
            : "border-white/[0.09] bg-gradient-to-b from-[#15161b] to-[#0f1013] hover:border-accent/40"
        )}
      >
        <span
          className={cn(
            "flex shrink-0 items-center justify-center border transition-colors duration-150",
            multi ? "size-[17px] rounded-[5px]" : "size-8 rounded-[8px]",
            selected ? "border-accent bg-accent text-[#0a0a0d]" : "border-white/[0.13] bg-white/[0.015]"
          )}
        >
          {selected ? <Check className={multi ? "size-3" : "size-4"} strokeWidth={3} /> : null}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-body text-[16px] font-semibold leading-snug tracking-[-0.01em] text-ink lg:text-[17px]">{label}</span>
          {detail ? <span className="mt-1.5 block font-body text-[13.5px] leading-normal text-ink-muted">{detail}</span> : null}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {selected && note ? (
          <motion.div
            key="note"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <p className="mt-[13px] rounded-r-[11px] border border-l-2 border-white/[0.13] border-l-accent bg-accent/[0.09] px-3.5 py-[11px] font-body text-[14px] leading-[1.45] text-ink lg:text-[15px]">
              {note}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
