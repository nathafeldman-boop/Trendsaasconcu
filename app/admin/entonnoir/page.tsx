import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { buildFunnel, type Journey } from "@/lib/admin/signup-funnel";

export const metadata: Metadata = {
  title: "Entonnoir — Admin SaaSFounder",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const PERIODS = [1, 7, 30, 90];

const pct = (n: number) => `${n.toLocaleString("fr-FR", { maximumFractionDigits: n < 10 ? 1 : 0 })} %`;

export default async function FunnelPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const requested = Number((await searchParams).p);
  const period = PERIODS.includes(requested) ? requested : 7;
  const supabase = await createClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("admin_signup_journeys", { p_days: period });
  if (error) console.error("admin_signup_journeys failed:", error.message);
  const journeys = ((data ?? []) as Journey[]).map((j) => ({ ...j, keys: j.keys ?? [] }));
  const rows = buildFunnel(journeys);
  const signups = rows[0].users;
  const paid = rows[rows.length - 1].users;
  // The biggest leak: the step that loses the most people from the one before.
  const leak = rows.slice(1).reduce((worst, r, i) => {
    const lost = rows[i].users - r.users;
    return lost > worst.lost ? { label: r.label, lost, from: rows[i].label } : worst;
  }, { label: "", lost: 0, from: "" });

  return (
    <div className="mx-auto max-w-5xl px-5 pb-20 pt-6 sm:px-8">
      <Link href="/admin" className="inline-flex items-center gap-1.5 font-body text-[13px] text-ink-muted hover:text-ink">
        <ArrowLeft className="size-3.5" /> Admin
      </Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Entonnoir inscrit → payant</h1>
          <p className="mt-1 font-body text-ink-muted">Les comptes créés sur la période, écran par écran jusqu&apos;au paiement. Clique sur une étape pour voir qui s&apos;est arrêté là.</p>
        </div>
        <div className="flex gap-2">
          {PERIODS.map((p) => (
            <Link
              key={p}
              href={`/admin/entonnoir?p=${p}`}
              className={`rounded-full border px-4 py-2 font-body text-[13px] ${p === period ? "border-ink bg-ink text-canvas" : "border-ink/15 text-ink-muted hover:text-ink"}`}
            >
              {p === 1 ? "24 h" : `${p} j`}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="glass-panel rounded-[16px] p-5">
          <p className="font-body text-[13px] text-ink-faint">Comptes créés</p>
          <p className="mt-1 font-display text-[30px] font-semibold text-ink">{signups}</p>
        </div>
        <div className="glass-panel rounded-[16px] p-5">
          <p className="font-body text-[13px] text-ink-faint">Payants</p>
          <p className="mt-1 font-display text-[30px] font-semibold text-ink">{paid}</p>
        </div>
        <div className="glass-panel rounded-[16px] border-2 border-accent/50 p-5">
          <p className="font-body text-[13px] text-ink-faint">Taux inscrit → payant</p>
          <p className="mt-1 font-display text-[30px] font-semibold text-accent">{signups ? pct((paid / signups) * 100) : "—"}</p>
        </div>
      </div>
      {leak.lost > 0 && (
        <p className="mt-3 rounded-[14px] bg-red-500/10 px-4 py-3 font-body text-[14px] text-red-300">
          La plus grosse fuite : <strong>{leak.lost} personnes</strong> partent entre « {leak.from} » et « {leak.label} ».
        </p>
      )}

      <div className="mt-6 flex flex-col gap-2">
        {rows.map((r, i) => {
          const lost = i === 0 ? 0 : rows[i - 1].users - r.users;
          return (
            <details key={r.id} className="glass-panel group rounded-[14px] px-4 py-3">
              <summary className="flex cursor-pointer list-none items-center gap-3 font-body">
                <span className="w-6 shrink-0 text-right font-mono text-[12px] text-ink-faint">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-[15px] font-semibold text-ink">{r.label}</span>
                    <span className="shrink-0 text-[14px] tabular-nums text-ink">
                      <strong>{r.users}</strong> <span className="text-ink-muted">· {pct(r.ofSignups)}</span>
                    </span>
                  </span>
                  <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-ink/10">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(r.ofSignups, r.users ? 1 : 0)}%` }} />
                  </span>
                  {i > 0 && (
                    <span className="mt-1 block text-[12px] text-ink-faint">
                      {pct(r.ofPrevious)} de l&apos;étape d&apos;avant
                      {lost > 0 && <span className="text-red-300"> · −{lost}</span>}
                      {r.leavers.length > 0 && <span> · {r.leavers.length} se sont arrêtés ici ▾</span>}
                    </span>
                  )}
                  {i === 0 && r.leavers.length > 0 && <span className="mt-1 block text-[12px] text-ink-faint">{r.leavers.length} n&apos;ont rien fait après le compte ▾</span>}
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
      <p className="mt-4 font-body text-[12px] text-ink-faint">
        Une étape compte tous ceux qui l&apos;ont atteinte ou sont allés plus loin. « Signe le contrat » existe depuis le 10 décembre : avant, c&apos;était l&apos;écran « dernière étape ».
      </p>
    </div>
  );
}
