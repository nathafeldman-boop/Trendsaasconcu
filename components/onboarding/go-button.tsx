import { cn } from "@/lib/utils";

/** The questionnaire's button: white, squared, an arrow at the end. */
export function GoButton({
  children = "Continuer",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "group inline-flex items-center justify-center gap-2.5 rounded-[10px] bg-white px-7 py-4 font-body text-[16px] font-semibold leading-none tracking-[-0.01em] text-[#0a0a0d] shadow-[0_10px_34px_-12px_rgba(174,185,204,0.4)] transition-[transform,opacity,background-color] duration-150 hover:bg-[#e9ecf2] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45",
        className
      )}
      {...props}
    >
      <span>{children}</span>
      <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5">
        →
      </span>
    </button>
  );
}
