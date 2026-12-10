import Link from "next/link";
import { PERIODS, periodLabel } from "@/lib/admin/visit-funnel";

/** 24 h / 7 j / 30 j / 90 j, as ?p= on the same page. */
export function PeriodTabs({ path, period }: { path: string; period: number }) {
  return (
    <div className="flex gap-2">
      {PERIODS.map((p) => (
        <Link
          key={p}
          href={`${path}?p=${p}`}
          className={`rounded-full border px-4 py-2 font-body text-[13px] ${p === period ? "border-ink bg-ink text-canvas" : "border-ink/15 text-ink-muted hover:text-ink"}`}
        >
          {periodLabel(p)}
        </Link>
      ))}
    </div>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-semibold text-ink">{title}</h1>
        <p className="mt-1 max-w-2xl font-body text-ink-muted">{sub}</p>
      </div>
      {children}
    </div>
  );
}

export function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "good" | "warn" | "bad" | "accent" }) {
  const color = tone === "good" ? "text-emerald-400" : tone === "warn" ? "text-amber-400" : tone === "bad" ? "text-red-400" : tone === "accent" ? "text-accent" : "text-ink";
  return (
    <div className="glass-panel rounded-[16px] p-5">
      <p className="font-body text-[13px] text-ink-faint">{label}</p>
      <p className={`mt-1 font-display text-[30px] font-semibold tabular-nums ${color}`}>{value}</p>
      {sub && <p className="mt-0.5 font-body text-[12px] text-ink-faint">{sub}</p>}
    </div>
  );
}

export function periodFrom(raw: string | undefined, fallback = 7) {
  const n = Number(raw);
  return PERIODS.includes(n) ? n : fallback;
}
