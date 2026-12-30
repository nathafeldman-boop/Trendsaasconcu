import * as React from "react";
import { cn } from "@/lib/utils";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  /** Read by screen readers only. */
  hideLabel?: boolean;
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, hideLabel, id, className, ...props }, ref) => {
    const inputId = id ?? props.name;
    return (
      <div className="flex flex-col gap-2">
        <label
          htmlFor={inputId}
          className={hideLabel ? "sr-only" : "font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-ink-muted"}
        >
          {label}
        </label>
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "h-[52px] rounded-lg border border-ink/12 bg-accent/5 px-4 font-body text-[15px] text-ink placeholder:text-ink-faint outline-none transition-colors duration-150",
            "focus:border-accent/60 focus:bg-accent/[0.08]",
            className
          )}
          {...props}
        />
      </div>
    );
  }
);
Input.displayName = "Input";
