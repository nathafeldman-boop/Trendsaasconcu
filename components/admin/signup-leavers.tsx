import { keepColor, pct } from "@/lib/admin/visit-funnel";
import type { FunnelRow } from "@/lib/admin/signup-funnel";

/** After the account: every step, and (on click) who stopped there. */
export function SignupLeavers({ rows }: { rows: FunnelRow[] }) {
  return (
    <div className="flex flex-col gap-1.5">
      {rows.map((r, i) => {
        const c = keepColor(r.ofPrevious);
        return (
          <details key={r.id} className="glass-panel rounded-[14px] px-4 py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-body">
              <span className="flex min-w-0 items-center gap-2">
                {i > 0 && <span className={`size-2.5 shrink-0 rounded-full ${c.dot}`} />}
                <span className="truncate text-[15px] font-semibold text-ink">{r.label}</span>
              </span>
              <span className="shrink-0 text-[13px] tabular-nums text-ink-muted">
                <strong className="text-ink">{r.users}</strong> · {pct(r.ofSignups)} des inscrits
                {i > 0 && <span className={c.text}> · {pct(r.ofPrevious)}</span>}
                {r.leavers.length > 0 && <span className="text-ink-faint"> · {r.leavers.length} arrêtés ici ▾</span>}
              </span>
            </summary>
            {r.leavers.length > 0 && (
              <ul className="mt-3 grid gap-1.5 border-t border-ink/10 pt-3 font-body text-[13px] sm:grid-cols-2">
                {r.leavers.map((j) => (
                  <li key={j.user_id} className="flex justify-between gap-3">
                    <span className="truncate text-ink">
                      {j.first_name?.trim() || "—"} <span className="text-ink-faint">{j.email}</span>
                    </span>
                    <span className="shrink-0 text-ink-faint">
                      {new Date(j.created_at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </details>
        );
      })}
    </div>
  );
}
