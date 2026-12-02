"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, BadgeCheck, ChevronDown, MessageCircle, RefreshCw } from "lucide-react";
import { CopyLink } from "@/components/creators/copy-link";
import type { CreatorAccount } from "@/lib/creators/store";
import { formatEuros, formatViews, PAYOUT_METHODS, payoutLabel, videoWarnings, whatsappUrl } from "@/lib/creators/program";
import { cn } from "@/lib/utils";
import { SITE_URL } from "@/lib/site";

async function post(body: object) {
  const res = await fetch("/api/admin/creators", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null);
  return !!res?.ok && (await res.json().catch(() => null))?.ok === true;
}

export function RefreshViewsButton() {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | string>("idle");
  return (
    <button
      type="button"
      disabled={state === "busy"}
      onClick={async () => {
        setState("busy");
        const res = await fetch("/api/creators/refresh").catch(() => null);
        const data = await res?.json().catch(() => null);
        setState(data ? `${data.updated} à jour${data.failed ? `, ${data.failed} en erreur` : ""}` : "Erreur");
        router.refresh();
      }}
      className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-4 py-2 font-body text-[13px] text-ink-muted hover:border-accent/40 hover:text-ink disabled:opacity-50"
    >
      <RefreshCw className={cn("size-3.5", state === "busy" && "animate-spin")} />
      {state === "idle" || state === "busy" ? "Actualiser les vues" : state}
    </button>
  );
}

function CreatorRow({ creator }: { creator: CreatorAccount }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const flagged = creator.videos.filter((v) => v.status === "active" && !v.verified_at && videoWarnings(v, creator.tiktok_handle).length > 0).length;

  async function pay() {
    if (!creator.payout_method && !window.confirm(`${creator.name} n'a pas encore dit où le payer. Enregistrer quand même un paiement ?`)) return;
    const typed = window.prompt(
      `Montant payé à ${creator.name} (en €) via ${payoutLabel(creator.payout_method)} :`,
      (creator.dueCents / 100).toFixed(2).replace(".", ",")
    );
    if (!typed) return;
    const cents = Math.round(Number(typed.replace(",", ".").replace(/[^\d.]/g, "")) * 100);
    if (!cents || cents <= 0) return window.alert("Montant invalide");
    setBusy(true);
    if (!(await post({ action: "payout", creatorId: creator.id, amountCents: cents }))) window.alert("Enregistrement impossible");
    setBusy(false);
    router.refresh();
  }

  async function editPayout() {
    const options = PAYOUT_METHODS.map((m, i) => `${i + 1}. ${m.label}`).join("\n");
    const pick = window.prompt(`Moyen de paiement de ${creator.name} :\n${options}\n\nTape le numéro :`, "1");
    const method = PAYOUT_METHODS[Number(pick) - 1];
    if (!method) return;
    const details = window.prompt(`${method.label} : coordonnées (${method.placeholder})`, creator.payout_method === method.id ? creator.payout_details : "");
    if (!details) return;
    if (!(await post({ action: "payout-details", creatorId: creator.id, method: method.id, details }))) window.alert("Coordonnées invalides");
    router.refresh();
  }

  async function editInstagram() {
    const handle = window.prompt(`@ Instagram de ${creator.name} :`, creator.instagram_handle ? `@${creator.instagram_handle}` : "");
    if (handle === null) return;
    if (!(await post({ action: "instagram-handle", creatorId: creator.id, handle }))) window.alert("@ Instagram invalide");
    router.refresh();
  }

  async function enterViews(videoId: string, current: number) {
    const typed = window.prompt("Vues du reel (d'après la capture envoyée par le créateur) :", String(current));
    if (typed === null) return;
    const views = Number(typed.replace(/[\s.,]/g, ""));
    if (!Number.isFinite(views) || views < 0) return window.alert("Nombre invalide");
    if (!(await post({ action: "manual-views", videoId, views }))) window.alert("Enregistrement impossible");
    router.refresh();
  }

  async function verifyVideo(videoId: string, verified: boolean) {
    if (!(await post({ action: "video-verified", videoId, verified }))) window.alert("Enregistrement impossible");
    router.refresh();
  }

  async function setFormat(videoId: string, format: "video" | "carousel") {
    if (!(await post({ action: "video-format", videoId, format }))) window.alert("Enregistrement impossible");
    router.refresh();
  }

  async function toggleVideo(videoId: string, status: "active" | "rejected") {
    const reason = status === "rejected" ? window.prompt("Raison (visible par le créateur) :", "Ne respecte pas les règles") : null;
    if (status === "rejected" && reason === null) return;
    await post({ action: "video-status", videoId, status, reason });
    router.refresh();
  }

  return (
    <>
      <tr className="border-t border-ink/10 align-top">
        <td className="py-3 pr-3">
          <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-1.5 text-left text-ink hover:text-accent">
            <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
            <span>
              {creator.name}
              {flagged > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[11.5px] font-semibold text-red-400">
                  <AlertTriangle className="size-3" /> {flagged} à vérifier
                </span>
              )}
              <span className="block text-[12px] text-ink-faint">
                TikTok @{creator.tiktok_handle}
                {creator.instagram_handle && <> · IG @{creator.instagram_handle}</>}
              </span>
            </span>
          </button>
        </td>
        <td className="py-3 pr-3">
          <a href={whatsappUrl(creator.phone)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ink hover:text-accent">
            <MessageCircle className="size-3.5" />
            {creator.phone}
          </a>
          {creator.email ? (
            <span className="block break-all text-[12px] text-ink-faint">
              {creator.email}
              {creator.reminders_off_at ? " · rappels arrêtés" : " · rappels actifs"}
            </span>
          ) : (
            <a
              href={whatsappUrl(
                creator.phone,
                `Hello ${creator.name.split(" ")[0]} ! Nouveauté 🔥 Ajoute ton email sur ta page créateur : ${SITE_URL}/createurs/${creator.token}\nOn te rappellera de poster pour ne jamais casser ta série. Et tu as maintenant 2 jokers par mois si tu rates un jour (malade, pas le temps…), ta série continue.`
              )}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block rounded-full bg-emerald-500 px-2.5 py-1 text-[11.5px] font-semibold text-canvas"
            >
              Demander son email
            </a>
          )}
        </td>
        <td className="py-3 pr-3">
          <span className={cn(!creator.payout_method && "text-amber-300")}>{payoutLabel(creator.payout_method)}</span>
          <span className="block select-all break-all text-[12px] text-ink-faint">{creator.payout_details}</span>
          <button type="button" onClick={editPayout} className="mt-1 text-[12px] text-accent hover:underline">
            {creator.payout_method ? "Modifier" : "Ajouter"}
          </button>
        </td>
        <td className="py-3 pr-3 text-right tabular-nums">{creator.videos.length}</td>
        <td className="py-3 pr-3 text-right tabular-nums">{formatViews(creator.views)}</td>
        <td className="py-3 pr-3 text-right tabular-nums">{formatEuros(creator.earnedCents)}</td>
        <td className="py-3 pr-3 text-right tabular-nums">{formatEuros(creator.paidCents)}</td>
        <td className={cn("py-3 pr-3 text-right font-semibold tabular-nums", creator.dueCents > 0 ? "text-accent" : "text-ink-faint")}>
          {formatEuros(creator.dueCents)}
        </td>
        <td className="py-3 text-right">
          <button
            type="button"
            disabled={busy}
            onClick={pay}
            className="rounded-full bg-accent px-3 py-1.5 text-[12.5px] font-semibold text-canvas disabled:opacity-40"
          >
            Payé
          </button>
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={9} className="pb-4">
            <div className="rounded-[12px] bg-ink/[0.03] p-3">
              <div className="mb-2 flex flex-wrap items-center gap-2 text-[12px] text-ink-faint">
                <button type="button" onClick={editInstagram} className="text-accent hover:underline">
                  {creator.instagram_handle ? "Modifier l'Instagram" : "Ajouter l'Instagram"}
                </button>{" "}
                · Inscrit le {new Date(creator.created_at).toLocaleDateString("fr-FR")} · série : {creator.streak.current} j · ce mois-ci{" "}
                {creator.streak.thisMonth}/{creator.streak.daysInThisMonth} j
                {creator.streak.completedMonths.length > 0 && ` · ${creator.streak.completedMonths.length} mois complet(s)`} · page perso :
                <CopyLink path={`/createurs/${creator.token}`} label="Copier son lien" />
              </div>
              {creator.videos.length === 0 && <p className="text-[13px] text-ink-muted">Pas encore de vidéo.</p>}
              {creator.videos.map((v) => {
                const post = creator.posts.find((p) => p.tiktok?.id === v.id || p.instagram?.id === v.id);
                const paired = Boolean(post?.tiktok && post?.instagram);
                const counted = post?.counted === v.platform;
                const warnings = v.status === "active" && !v.verified_at ? videoWarnings(v, creator.tiktok_handle) : [];
                return (
                <div key={v.id} className="flex items-center justify-between gap-3 border-t border-ink/5 py-2 text-[13px]">
                  <a href={v.url} target="_blank" rel="noreferrer" className="min-w-0 truncate text-ink hover:text-accent">
                    {v.url.replace("https://www.", "")}
                    <span className="block text-[11.5px] text-ink-faint">
                      {v.status === "rejected" ? `Refusée : ${v.rejected_reason ?? ""}` : v.last_error ? `Erreur : ${v.last_error}` : "OK"}
                      {v.views_checked_at && ` · lu le ${new Date(v.views_checked_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}`}
                    </span>
                    {warnings.map((w) => (
                      <span key={w} className="mt-1 flex items-center gap-1.5 rounded-[8px] bg-red-500/15 px-2 py-1 text-[12px] font-semibold text-red-400">
                        <AlertTriangle className="size-3.5 shrink-0" /> {w}
                      </span>
                    ))}
                    {v.verified_at && (
                      <span className="mt-1 flex items-center gap-1.5 text-[12px] font-semibold text-emerald-400">
                        <BadgeCheck className="size-3.5 shrink-0" /> Vérifiée le {new Date(v.verified_at).toLocaleDateString("fr-FR")}
                      </span>
                    )}
                  </a>
                  <span className="shrink-0 tabular-nums">
                    {v.platform === "instagram" ? "IG" : "TT"}
                    {v.format === "carousel" && " · 🖼️ carrousel"} · {formatViews(Number(v.views))} vues ·{" "}
                    {counted ? formatEuros(post?.earnedCents ?? 0) : paired ? "non comptée (l'autre fait plus)" : formatEuros(0)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFormat(v.id, v.format === "carousel" ? "video" : "carousel")}
                    className="shrink-0 rounded-full border border-ink/15 px-2.5 py-1 text-[12px] text-ink-muted hover:text-ink"
                    title="Changer le format (le carrousel est payé moins cher)"
                  >
                    {v.format === "carousel" ? "→ Vidéo" : "→ Carrousel"}
                  </button>
                  {v.platform === "instagram" && (
                    <button
                      type="button"
                      onClick={() => enterViews(v.id, Number(v.views))}
                      className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-[12px] font-semibold text-canvas"
                    >
                      Saisir les vues
                    </button>
                  )}
                  {v.status === "active" && (warnings.length > 0 || v.verified_at) && (
                    <button
                      type="button"
                      onClick={() => verifyVideo(v.id, !v.verified_at)}
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold",
                        v.verified_at ? "border border-ink/15 text-ink-muted hover:text-ink" : "bg-emerald-500 text-canvas"
                      )}
                    >
                      {v.verified_at ? "Annuler la vérif" : "Vérifier"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleVideo(v.id, v.status === "active" ? "rejected" : "active")}
                    className="shrink-0 rounded-full border border-ink/15 px-2.5 py-1 text-[12px] text-ink-muted hover:text-ink"
                  >
                    {v.status === "active" ? "Refuser" : "Réactiver"}
                  </button>
                </div>
                );
              })}
              {creator.payouts.length > 0 && (
                <p className="mt-2 text-[12px] text-ink-faint">
                  Paiements : {creator.payouts.map((p) => `${formatEuros(p.amount_cents)} le ${new Date(p.created_at).toLocaleDateString("fr-FR")}`).join(" · ")}
                </p>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export function CreatorsTable({ creators }: { creators: CreatorAccount[] }) {
  if (creators.length === 0) {
    return <p className="font-body text-[14px] text-ink-muted">Aucun créateur inscrit pour l&apos;instant. Partage le lien d&apos;inscription.</p>;
  }
  const flagged = creators.flatMap((c) => c.videos.filter((v) => v.status === "active" && !v.verified_at && videoWarnings(v, c.tiktok_handle).length > 0));
  return (
    <div className="overflow-x-auto">
      {flagged.length > 0 && (
        <p className="mb-4 flex items-center gap-2 rounded-[12px] border border-red-500/40 bg-red-500/10 px-4 py-3 font-body text-[14px] font-semibold text-red-400">
          <AlertTriangle className="size-4 shrink-0" />
          {flagged.length} vidéo{flagged.length > 1 ? "s" : ""} à vérifier avant de payer (autre compte ou vues suspectes) : ouvre les créateurs marqués en rouge.
        </p>
      )}
      <table className="w-full min-w-[900px] font-body text-[13.5px] text-ink-muted">
        <thead>
          <tr className="text-left font-mono text-[10.5px] uppercase tracking-[0.15em] text-ink-faint">
            <th className="pb-2">Créateur</th>
            <th className="pb-2">Téléphone</th>
            <th className="pb-2">Où le payer</th>
            <th className="pb-2 text-right">Vidéos</th>
            <th className="pb-2 text-right">Vues</th>
            <th className="pb-2 text-right">Gagné</th>
            <th className="pb-2 text-right">Payé</th>
            <th className="pb-2 text-right">À payer</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {creators.map((c) => (
            <CreatorRow key={c.id} creator={c} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
