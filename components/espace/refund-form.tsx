"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

// The 48-hour guarantee request. The server checks every condition; the
// request can only be sent once they are all met.

type Status = { existing: { created_at: string; status: string } | null; purchaseAt: string | null; deadline: string | null; expired: boolean; active: boolean };
type Check = { ok: boolean; problems: string[]; day1?: number; day2?: number };

const empty = () => ["", "", ""];

function fmt(iso: string) {
  return new Date(iso).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" });
}

export function RefundForm() {
  const [status, setStatus] = useState<Status | null>(null);
  const [day1, setDay1] = useState(empty);
  const [day2, setDay2] = useState(empty);
  const [noSale, setNoSale] = useState(false);
  const [check, setCheck] = useState<Check | null>(null);
  const [busy, setBusy] = useState<"check" | "send" | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    fetch("/api/refund")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus({ existing: null, purchaseAt: null, deadline: null, expired: false, active: false }));
  }, []);

  async function run(mode: "check" | "send") {
    setBusy(mode);
    const res = await fetch("/api/refund", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ day1, day2, noSale, check: mode === "check" }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as Check | null;
    setBusy(null);
    if (!data) return setCheck({ ok: false, problems: ["Vérification impossible, réessaie."] });
    if (mode === "send" && data.ok) setSent(true);
    setCheck(data);
  }

  const expired = !!status?.expired;
  const blockedUpfront = !status?.purchaseAt || expired || !status.active || !!status.existing;

  return (
    <div className="mx-auto max-w-2xl font-body">
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink-faint">Garantie 48 h</p>
      <h1 className="mt-2 font-display text-[30px] font-semibold leading-tight text-ink">Demander le remboursement</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
        La garantie rembourse ton premier paiement si tu as appliqué la méthode 48 h sans faire de vente. La demande ne peut être envoyée
        que si toutes les conditions sont remplies.{" "}
        <Link href="/remboursement" className="underline underline-offset-2">
          Voir les conditions
        </Link>
      </p>

      {!status ? (
        <p className="mt-8 flex items-center gap-2 text-ink-muted">
          <Loader2 className="size-4 animate-spin" /> Chargement…
        </p>
      ) : sent || status.existing ? (
        <div className="mt-8 rounded-[16px] border border-success/40 bg-success/10 p-5 text-ink">
          <p className="font-semibold">Ta demande est enregistrée{status.existing ? ` (le ${fmt(status.existing.created_at)})` : ""}.</p>
          <p className="mt-1 text-[14.5px] text-ink-muted">On vérifie tes vidéos et on te répond sous 72 h. Le remboursement arrive ensuite sous 14 jours sur ton moyen de paiement.</p>
        </div>
      ) : blockedUpfront ? (
        <div className="mt-8 rounded-[16px] border border-red-400/40 bg-red-400/10 p-5 text-ink">
          <p className="font-semibold">Tu ne peux pas faire de demande.</p>
          <ul className="mt-2 list-disc pl-5 text-[14.5px] text-ink-muted">
            {!status.purchaseAt && <li>Aucun paiement trouvé sur ton compte.</li>}
            {expired && status.deadline && <li>Le délai de 48 h après ton achat est dépassé depuis le {fmt(status.deadline)}.</li>}
            {status.purchaseAt && !status.active && <li>Ta formule est résiliée : une résiliation vaut renoncement à la garantie.</li>}
          </ul>
        </div>
      ) : (
        <>
          <div className="mt-6 rounded-[16px] border border-ink/12 p-4 text-[14px] text-ink-muted">
            Achat le <strong className="text-ink">{fmt(status.purchaseAt!)}</strong> · demande possible jusqu&apos;au{" "}
            <strong className="text-ink">{fmt(status.deadline!)}</strong>.
          </div>

          {([
            ["Jour 1 : tes 3 vidéos des premières 24 h", day1, setDay1],
            ["Jour 2 : tes 3 vidéos des 24 h suivantes", day2, setDay2],
          ] as const).map(([label, values, set]) => (
            <fieldset key={label} className="mt-6">
              <legend className="font-semibold text-ink">{label}</legend>
              <div className="mt-2 flex flex-col gap-2">
                {values.map((v, i) => (
                  <input
                    key={i}
                    value={v}
                    inputMode="url"
                    placeholder="Lien TikTok, Instagram ou YouTube"
                    onChange={(e) => {
                      set(values.map((x, j) => (j === i ? e.target.value : x)));
                      setCheck(null);
                    }}
                    className="w-full rounded-[12px] border border-ink/15 bg-transparent px-3.5 py-3 text-[15px] text-ink placeholder:text-ink-faint focus:border-accent/60 focus:outline-none"
                  />
                ))}
              </div>
            </fieldset>
          ))}

          <label className="mt-6 flex items-start gap-3 text-[14.5px] text-ink">
            <input type="checkbox" checked={noSale} onChange={(e) => {
                setNoSale(e.target.checked);
                setCheck(null);
              }} className="mt-1 size-4" />
            Je confirme n&apos;avoir fait aucune vente avec mon SaaS depuis mon achat.
          </label>

          {check && (
            <div className={cn("mt-6 rounded-[16px] border p-4 text-[14.5px]", check.ok ? "border-success/40 bg-success/10" : "border-red-400/40 bg-red-400/10")}>
              {check.ok ? (
                <p className="flex items-center gap-2 font-semibold text-ink">
                  <CheckCircle2 className="size-4 text-success" /> Toutes les conditions sont remplies : tu peux envoyer ta demande.
                </p>
              ) : (
                <>
                  <p className="flex items-center gap-2 font-semibold text-ink">
                    <XCircle className="size-4 text-red-400" /> Les conditions ne sont pas remplies :
                  </p>
                  <ul className="mt-2 list-disc pl-5 text-ink-muted">
                    {check.problems.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => run("check")}
              className="rounded-full border border-ink/20 px-5 py-3 text-[15px] font-semibold text-ink disabled:opacity-50"
            >
              {busy === "check" ? "Vérification…" : "Vérifier mes vidéos"}
            </button>
            <button
              type="button"
              disabled={busy !== null || !check?.ok}
              onClick={() => run("send")}
              className="rounded-full bg-accent px-5 py-3 text-[15px] font-semibold text-canvas disabled:opacity-40"
            >
              {busy === "send" ? "Envoi…" : "Envoyer ma demande"}
            </button>
          </div>
          <p className="mt-2 text-[12.5px] text-ink-faint">« Envoyer ma demande » s&apos;active une fois les vidéos vérifiées et toutes les conditions remplies.</p>
        </>
      )}
    </div>
  );
}
