import { cn } from "@/lib/utils";

// The SaaSFounder mark: two slanted leaves, white over blue (#335CAB).
export function LogoGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 155" className={className} aria-hidden>
      <path d="M195 5H105C75 5 52 30 45 70H150C160 40 175 20 195 5Z" fill="#ffffff" />
      <path d="M150 83H45C20 83 5 110 0 150H100C125 150 145 115 150 83Z" fill="#335CAB" />
    </svg>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <div className={cn("flex size-8 shrink-0 items-center justify-center", className)}>
      <LogoGlyph className="h-[22px] w-auto" />
    </div>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <LogoMark />
      <span className="font-display text-[18px] font-semibold tracking-tight">
        <span className="text-white">SaaS</span>
        <span className="text-[#4A74C9]">Founder</span>
      </span>
    </div>
  );
}
