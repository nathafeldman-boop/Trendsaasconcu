import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { RefundActions } from "@/components/admin/refund-actions";

export const metadata: Metadata = { title: "Remboursements — Admin SaaSFounder", robots: { index: false, follow: false } };

type Video = { url: string; platform: string; day: number; postedAt: string | null; verified: boolean };
type Row = { id: string; user_id: string; created_at: string; purchase_at: string; plan: string | null; videos: Video[]; status: string; note: string | null };

const fmt = (iso: string) => new Date(iso).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" });

export default async function RefundsAdminPage() {
  const admin = createAdminClient();
  const { data } = admin ? await admin.from("refund_requests").select("*").order("created_at", { ascending: false }) : { data: [] };
  const rows = (data ?? []) as Row[];
  const ids = rows.map((r) => r.user_id);
  const { data: profiles } = admin && ids.length ? await admin.from("profiles").select("id, email, first_name, stripe_customer_id").in("id", ids) : { data: [] };
  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));

  return (
    <div className="mx-auto max-w-4xl px-5 pb-20 pt-6 font-body sm:px-8">
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-[13px] text-ink-muted hover:text-ink">
        <ArrowLeft className="size-3.5" /> Admin
      </Link>
      <h1 className="mt-4 font-display text-3xl font-semibold text-ink">Remboursements (garantie 48 h)</h1>
      <p className="mt-1 text-ink-muted">
        Une demande n&apos;arrive ici que si le délai, l&apos;abonnement actif et les 3 vidéos par jour sont vérifiés. Les vidéos TikTok sont
        datées automatiquement ; Instagram et YouTube sont à regarder avant de rembourser. Le remboursement se fait dans Stripe.
      </p>
      {rows.length === 0 && <p className="mt-8 text-ink-muted">Aucune demande.</p>}
      <div className="mt-6 flex flex-col gap-4">
        {rows.map((r) => {
          const p = byId.get(r.user_id);
          return (
            <div key={r.id} className="glass-panel rounded-[16px] p-4 text-[14px] text-ink-muted">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-ink">{p?.first_name || p?.email || r.user_id}</p>
                  <p className="text-[12.5px]">
                    {p?.email} · formule {r.plan ?? "?"} · achat {fmt(r.purchase_at)} · demande {fmt(r.created_at)}
                  </p>
                </div>
                <span className="rounded-full bg-ink/[0.06] px-2.5 py-1 text-[12px] font-semibold text-ink">
                  {r.status === "pending" ? "À traiter" : r.status === "refunded" ? "Remboursé" : "Refusé"}
                </span>
              </div>
              <ul className="mt-3 flex flex-col gap-1">
                {r.videos.map((v) => (
                  <li key={v.url} className="break-all">
                    Jour {v.day} ·{" "}
                    <a href={v.url} target="_blank" rel="noreferrer" className="text-accent underline">
                      {v.url}
                    </a>{" "}
                    {v.verified ? `· publiée le ${v.postedAt ? fmt(v.postedAt) : "?"} ✅` : "· date à vérifier ⚠️"}
                  </li>
                ))}
              </ul>
              {r.note && <p className="mt-2 text-[12.5px]">Note : {r.note}</p>}
              <RefundActions id={r.id} status={r.status} stripeCustomer={p?.stripe_customer_id ?? null} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
