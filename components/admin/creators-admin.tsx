"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, BadgeCheck, Check, ChevronDown, Copy, MessageCircle, Play, RefreshCw } from "lucide-react";
import { CopyLink } from "@/components/creators/copy-link";
import type { CreatorAccount, CreatorVideo } from "@/lib/creators/store";
import { formatEuros, formatViews, hasPaypal, payableCents, payoutLabel, videoWarnings, whatsappUrl } from "@/lib/creators/program";
import { creatorStats, embedUrl, paidMessage, type CreatorStats } from "@/lib/creators/stats";
import { cn } from "@/lib/utils";
import { SITE_URL } from "@/lib/site";

async function post(body: object): Promise<{ ok: boolean; emailed?: boolean }> {
  const res = await fetch("/api/admin/creators", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null);
  const data = res?.ok ? await res.json().catch(() => null) : null;
  return { ok: data?.ok === true, emailed: data?.emailed === true };
}

/**
 * Copies a value, also on phones: the Clipboard API first, then a selected
 * hidden textarea (older iOS Safari). IBANs are copied without spaces.
 */
async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, value.length);
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

function CopyButton({ value, label, big }: { value: string; label: string; big?: boolean }) {
  const [copied, setCopied] = useState(false);
  if (!value) return null;
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(value)) {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        }
      }}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold transition-colors",
        big ? "bg-ink px-4 py-2.5 text-[14px] text-canvas" : "border border-ink/15 px-3 py-1.5 text-[12.5px] text-ink-muted hover:text-ink",
        copied && "bg-emerald-500 text-canvas"
      )}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {copied ? "Copié" : label}
    </button>
  );
}

const payoutCopyValue = (c: CreatorAccount) => (hasPaypal(c) ? c.payout_details : "");

/** Creators are paid by PayPal only: for those without one, a ready WhatsApp message asking for it. */
function AskPaypal({ creator }: { creator: CreatorAccount }) {
  if (hasPaypal(creator)) return null;
  const first = creator.name.trim().split(/\s+/)[0] || creator.name;
  const text = `Salut ${first} ! On paie désormais uniquement par PayPal 💸 Ajoute ton e-mail PayPal sur ta page pour recevoir tes gains dimanche : ${SITE_URL}/createurs/${creator.token}`;
  return (
    <div className="mt-2 rounded-[10px] border border-amber-300/40 bg-amber-300/10 px-3 py-2 text-[12.5px] text-ink">
      <p className="font-semibold">
        Pas de PayPal{creator.payout_method ? ` (a donné : ${payoutLabel(creator.payout_method)})` : ""} : impossible de le payer.
      </p>
      <a href={whatsappUrl(creator.phone, text)} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1.5 font-semibold text-canvas">
        <MessageCircle className="size-3.5" /> Lui demander son PayPal
      </a>
    </div>
  );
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

/** After a payment is recorded: the ready-to-send WhatsApp message (a link, so phones open it without a popup block). */
function PaidNotice({ creator, amountCents, emailed }: { creator: CreatorAccount; amountCents: number; emailed: boolean }) {
  const text = paidMessage(creator, amountCents, `${SITE_URL}/createurs/${creator.token}`);
  return (
    <div className="mt-3 rounded-[12px] border border-emerald-500/40 bg-emerald-500/10 p-3 font-body text-[13px] text-ink">
      <p className="font-semibold">
        ✅ {formatEuros(amountCents)} enregistrés.{" "}
        {creator.email ? (emailed ? "Email « tu as été payé » envoyé." : "L'email n'a pas pu partir (envoi d'emails pas configuré).") : "Pas d'email enregistré."}
      </p>
      <a
        href={whatsappUrl(creator.phone, text)}
        target="_blank"
        rel="noreferrer"
        className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2.5 text-[14px] font-semibold text-canvas"
      >
        <MessageCircle className="size-4" /> Lui dire sur WhatsApp
      </a>
    </div>
  );
}

function usePay(creator: CreatorAccount) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ amountCents: number; emailed: boolean } | null>(null);
  async function pay() {
    if (!hasPaypal(creator) && !window.confirm(`${creator.name} n'a pas de PayPal. Enregistrer quand même un paiement ?`)) return;
    const typed = window.prompt(
      `Tu as envoyé combien à ${creator.name} (en €) via ${payoutLabel(creator.payout_method)} ?\nOn lui enverra un email « tu as été payé ».`,
      String(payableCents(creator.dueCents) / 100)
    );
    if (!typed) return;
    const cents = Math.round(Number(typed.replace(",", ".").replace(/[^\d.]/g, "")) * 100);
    if (!cents || cents <= 0) return window.alert("Montant invalide");
    setBusy(true);
    const res = await post({ action: "payout", creatorId: creator.id, amountCents: cents });
    setBusy(false);
    if (!res.ok) return window.alert("Enregistrement impossible");
    setDone({ amountCents: cents, emailed: Boolean(res.emailed) });
    router.refresh();
  }
  return { pay, busy, done };
}

function PayButton({ busy, onClick, due }: { busy: boolean; onClick: () => void; due: number }) {
  return (
    <button
      type="button"
      disabled={busy}
      onClick={onClick}
      className={cn(
        "rounded-full px-4 py-2.5 text-[14px] font-semibold disabled:opacity-40",
        due > 0 ? "bg-accent text-canvas" : "border border-ink/15 text-ink-muted"
      )}
    >
      {busy ? "…" : "Marquer payé"}
    </button>
  );
}

/** Sunday payroll: everyone owed money, with what to copy and one tap to mark paid. */
export function PayrollPanel({ creators }: { creators: CreatorAccount[] }) {
  const due = creators.filter((c) => payableCents(c.dueCents) > 0).sort((a, b) => b.dueCents - a.dueCents);
  const total = due.reduce((s, c) => s + payableCents(c.dueCents), 0);
  if (due.length === 0) return <p className="font-body text-[14px] text-ink-muted">Personne à payer pour l&apos;instant. ✅</p>;
  return (
    <div>
      <p className="font-body text-[14px] text-ink-muted">
        {due.length} créateur{due.length > 1 ? "s" : ""} à payer · total <strong className="text-ink">{formatEuros(total)}</strong>. Pour chacun : copie
        ses coordonnées, envoie le virement depuis ta banque, puis touche « Marquer payé ».
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {due.map((c) => (
          <PayrollCard key={c.id} creator={c} />
        ))}
      </div>
    </div>
  );
}

function PayrollCard({ creator }: { creator: CreatorAccount }) {
  const { pay, busy, done } = usePay(creator);
  const flagged = creator.videos.filter((v) => v.status === "active" && !v.verified_at && videoWarnings(v, creator.tiktok_handle).length > 0).length;
  return (
    <div className="glass-panel rounded-[14px] p-4 font-body">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-ink">{creator.name}</p>
          <p className="text-[12.5px] text-ink-faint">@{creator.tiktok_handle}</p>
        </div>
        <div className="text-right">
          <p className="font-display text-[22px] font-semibold text-accent">{formatEuros(payableCents(creator.dueCents))}</p>
          {payableCents(creator.dueCents) !== creator.dueCents && <p className="text-[11.5px] text-ink-faint">arrondi de {formatEuros(creator.dueCents)}</p>}
        </div>
      </div>
      {flagged > 0 && (
        <p className="mt-2 flex items-center gap-1.5 rounded-[8px] bg-red-500/15 px-2 py-1 text-[12.5px] font-semibold text-red-400">
          <AlertTriangle className="size-3.5" /> {flagged} vidéo{flagged > 1 ? "s" : ""} à vérifier avant de payer
        </p>
      )}
      {hasPaypal(creator) ? (
        <>
          <p className="mt-3 text-[12.5px] text-ink-faint">PayPal</p>
          <p className="mt-0.5 break-all font-mono text-[14px] text-ink">{creator.payout_details}</p>
        </>
      ) : (
        <AskPaypal creator={creator} />
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <CopyButton value={payoutCopyValue(creator)} label="Copier l'e-mail PayPal" big />
        <CopyButton value={creator.name} label="Copier le nom" />
        <CopyButton value={String(payableCents(creator.dueCents) / 100)} label="Copier le montant" />
        <PayButton busy={busy} onClick={pay} due={payableCents(creator.dueCents)} />
      </div>
      {done && <PaidNotice creator={creator} amountCents={done.amountCents} emailed={done.emailed} />}
    </div>
  );
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="rounded-[10px] bg-ink/[0.04] px-3 py-2">
      <p className="text-[11px] text-ink-faint">{label}</p>
      <p className={cn("text-[14.5px] font-semibold tabular-nums", strong ? "text-accent" : "text-ink")}>{value}</p>
    </div>
  );
}

function ago(iso: string | null) {
  if (!iso) return "jamais";
  const hours = Math.round((Date.now() - new Date(iso).getTime()) / 3_600_000);
  if (hours < 1) return "il y a moins d'1 h";
  if (hours < 48) return `il y a ${hours} h`;
  return `il y a ${Math.round(hours / 24)} j`;
}

function StatsGrid({ creator, stats }: { creator: CreatorAccount; stats: CreatorStats }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Stat label="Posts aujourd'hui" value={String(stats.postsToday)} />
      <Stat label="Posts 7 j / 30 j" value={`${stats.posts7d} / ${stats.posts30d}`} />
      <Stat label="Jours actifs (7 j)" value={`${stats.activeDays7d}/7`} />
      <Stat label="Dernier post" value={ago(stats.lastPostAt)} />
      <Stat label="Vues 7 j" value={formatViews(stats.views7d)} />
      <Stat label="Gagné 7 j" value={formatEuros(stats.earned7dCents)} />
      <Stat label="Vues moy. / post" value={formatViews(stats.avgViews)} />
      <Stat label="Meilleur post" value={stats.best ? `${formatViews(stats.best.views)} vues` : "—"} />
      <Stat label="Vues TikTok" value={formatViews(stats.tiktokViews)} />
      <Stat label="Vues Instagram" value={formatViews(stats.instagramViews)} />
      <Stat label="Série" value={`${creator.streak.current} j · ${creator.streak.thisMonth}/${creator.streak.daysInThisMonth} ce mois`} />
      <Stat label="Carrousels" value={String(stats.carousels)} />
      <Stat label="Total gagné" value={formatEuros(creator.earnedCents)} />
      <Stat label="Déjà payé" value={formatEuros(creator.paidCents)} />
      <Stat label="Dernier paiement" value={stats.lastPayoutAt ? new Date(stats.lastPayoutAt).toLocaleDateString("fr-FR") : "jamais"} />
      <Stat label="À payer (arrondi)" value={`${formatEuros(payableCents(creator.dueCents))} · exact ${formatEuros(creator.dueCents)}`} strong />
    </div>
  );
}

export function VideoPlayer({ video }: { video: CreatorVideo }) {
  const [show, setShow] = useState(false);
  const src = embedUrl(video);
  if (!src) return null;
  if (!show) {
    return (
      <button
        type="button"
        onClick={() => setShow(true)}
        className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[12.5px] font-semibold text-canvas"
      >
        <Play className="size-3.5" /> Voir ici
      </button>
    );
  }
  return (
    <div className="mt-2 w-full max-w-[340px] overflow-hidden rounded-[12px] border border-ink/10 bg-black">
      <iframe
        src={src}
        title="Vidéo du créateur"
        loading="lazy"
        allow="encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        className={video.platform === "tiktok" ? "aspect-[9/16] w-full" : "h-[620px] w-full"}
      />
    </div>
  );
}

function CreatorCard({ creator }: { creator: CreatorAccount }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { pay, busy, done } = usePay(creator);
  const stats = creatorStats(creator);
  const flagged = creator.videos.filter((v) => v.status === "active" && !v.verified_at && videoWarnings(v, creator.tiktok_handle).length > 0).length;

  async function editPayout() {
    const details = window.prompt(`E-mail PayPal de ${creator.name} :`, hasPaypal(creator) ? creator.payout_details : "");
    if (!details) return;
    if (!(await post({ action: "payout-details", creatorId: creator.id, method: "paypal", details })).ok) window.alert("E-mail PayPal invalide");
    router.refresh();
  }

  async function editInstagram() {
    const handle = window.prompt(`@ Instagram de ${creator.name} :`, creator.instagram_handle ? `@${creator.instagram_handle}` : "");
    if (handle === null) return;
    if (!(await post({ action: "instagram-handle", creatorId: creator.id, handle })).ok) window.alert("@ Instagram invalide");
    router.refresh();
  }

  async function enterViews(videoId: string, current: number) {
    const typed = window.prompt("Vues du reel (d'après la capture envoyée par le créateur) :", String(current));
    if (typed === null) return;
    const views = Number(typed.replace(/[\s.,]/g, ""));
    if (!Number.isFinite(views) || views < 0) return window.alert("Nombre invalide");
    if (!(await post({ action: "manual-views", videoId, views })).ok) window.alert("Enregistrement impossible");
    router.refresh();
  }

  async function verifyVideo(videoId: string, verified: boolean) {
    if (!(await post({ action: "video-verified", videoId, verified })).ok) window.alert("Enregistrement impossible");
    router.refresh();
  }

  async function setFormat(videoId: string, format: "video" | "carousel") {
    if (!(await post({ action: "video-format", videoId, format })).ok) window.alert("Enregistrement impossible");
    router.refresh();
  }

  async function remove() {
    if (!window.confirm(`Tu souhaites supprimer le créateur ${creator.name} ?`)) return;
    const owed = creator.dueCents > 0 ? `\n\nAttention : il lui reste ${formatEuros(creator.dueCents)} à payer.` : "";
    if (!window.confirm(`Tu es sûr ? ${creator.name}, ses ${creator.videos.length} vidéos et son historique de paiements seront supprimés définitivement.${owed}`)) return;
    if (!(await post({ action: "delete-creator", creatorId: creator.id })).ok) return window.alert("Suppression impossible");
    router.refresh();
  }

  async function toggleVideo(videoId: string, status: "active" | "rejected") {
    const reason = status === "rejected" ? window.prompt("Raison (visible par le créateur) :", "Ne respecte pas les règles") : null;
    if (status === "rejected" && reason === null) return;
    await post({ action: "video-status", videoId, status, reason });
    router.refresh();
  }

  return (
    <div className="glass-panel rounded-[16px] p-4 font-body text-[13.5px] text-ink-muted">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <button type="button" onClick={() => setOpen(!open)} className="flex min-w-0 items-start gap-2 text-left">
          <ChevronDown className={cn("mt-1 size-4 shrink-0 transition-transform", open && "rotate-180")} />
          <span className="min-w-0">
            <span className="block text-[16px] font-semibold text-ink">
              {creator.name}
              {flagged > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 align-middle text-[11.5px] font-semibold text-red-400">
                  <AlertTriangle className="size-3" /> {flagged} à vérifier
                </span>
              )}
            </span>
            <span className="block text-[12px] text-ink-faint">
              TikTok @{creator.tiktok_handle}
              {creator.instagram_handle && <> · IG @{creator.instagram_handle}</>} · inscrit le {new Date(creator.created_at).toLocaleDateString("fr-FR")}
            </span>
          </span>
        </button>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-[11px] text-ink-faint">À payer</p>
            <p className={cn("font-display text-[20px] font-semibold", payableCents(creator.dueCents) > 0 ? "text-accent" : "text-ink-faint")}>
              {formatEuros(payableCents(creator.dueCents))}
            </p>
          </div>
          <PayButton busy={busy} onClick={pay} due={payableCents(creator.dueCents)} />
        </div>
      </div>
      <p className="mt-1.5 pl-6 text-[12.5px] text-ink-faint">
        {stats.posts7d} post{stats.posts7d > 1 ? "s" : ""} cette semaine · {formatViews(stats.views7d)} nouvelles vues · dernier post {ago(stats.lastPostAt)}
      </p>
      {/* Their personal link, always visible: for a creator who lost it. */}
      <div className="mt-2 flex flex-wrap items-center gap-2 pl-6">
        <CopyButton value={`${SITE_URL}/createurs/${creator.token}`} label="Copier son lien" />
        <a
          href={whatsappUrl(creator.phone, `Salut ${creator.name.split(" ")[0]} ! Voici ton lien créateur SaaSFounder, garde-le bien : ${SITE_URL}/createurs/${creator.token}`)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[12.5px] font-semibold text-emerald-400"
        >
          <MessageCircle className="size-3.5" /> Lui envoyer sur WhatsApp
        </a>
      </div>
      {done && <PaidNotice creator={creator} amountCents={done.amountCents} emailed={done.emailed} />}

      {open && (
        <>
      <StatsGrid creator={creator} stats={stats} />

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-[12px] border border-ink/10 p-3">
          <p className="text-[11px] uppercase tracking-[0.12em] text-ink-faint">PayPal</p>
          {hasPaypal(creator) ? <p className="mt-1 break-all font-mono text-[14px] text-ink">{creator.payout_details}</p> : <AskPaypal creator={creator} />}
          <div className="mt-2 flex flex-wrap gap-2">
            <CopyButton value={payoutCopyValue(creator)} label="Copier l'e-mail PayPal" big />
            <button type="button" onClick={editPayout} className="text-[12.5px] text-accent hover:underline">
              {hasPaypal(creator) ? "Modifier" : "Ajouter son PayPal"}
            </button>
          </div>
        </div>
        <div className="rounded-[12px] border border-ink/10 p-3">
          <p className="text-[11px] uppercase tracking-[0.12em] text-ink-faint">Contact</p>
          <a href={whatsappUrl(creator.phone)} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1.5 text-ink hover:text-accent">
            <MessageCircle className="size-3.5" /> {creator.phone}
          </a>
          {creator.email ? (
            <p className="break-all text-[12.5px] text-ink-faint">
              {creator.email} · {creator.reminders_off_at ? "rappels arrêtés" : "rappels actifs"}
            </p>
          ) : (
            <a
              href={whatsappUrl(
                creator.phone,
                `Hello ${creator.name.split(" ")[0]} ! Ajoute ton email sur ta page créateur : ${SITE_URL}/createurs/${creator.token}\nTu recevras un message à chaque paiement et un rappel pour ne pas casser ta série.`
              )}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block rounded-full bg-emerald-500 px-2.5 py-1 text-[11.5px] font-semibold text-canvas"
            >
              Demander son email
            </a>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <CopyButton value={creator.phone} label="Copier le numéro" />
            {creator.email && <CopyButton value={creator.email} label="Copier l'email" />}
            <CopyLink path={`/createurs/${creator.token}`} label="Copier sa page" />
            <button type="button" onClick={editInstagram} className="text-[12.5px] text-accent hover:underline">
              {creator.instagram_handle ? "Modifier l'Instagram" : "Ajouter l'Instagram"}
            </button>
          </div>
        </div>
      </div>

        <div className="mt-4">
          <p className="text-[11px] uppercase tracking-[0.12em] text-ink-faint">Vidéos ({creator.videos.length})</p>
          {creator.videos.length === 0 && <p className="text-[13px] text-ink-muted">Pas encore de vidéo.</p>}
          {creator.videos.map((v) => {
            const vpost = creator.posts.find((p) => p.tiktok?.id === v.id || p.instagram?.id === v.id);
            const paired = Boolean(vpost?.tiktok && vpost?.instagram);
            const counted = vpost?.counted === v.platform;
            const warnings = v.status === "active" && !v.verified_at ? videoWarnings(v, creator.tiktok_handle) : [];
            return (
              <div key={v.id} className="border-t border-ink/5 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-ink/[0.06] px-2 py-0.5 text-[11.5px] font-semibold text-ink">
                    {v.platform === "instagram" ? "Instagram" : "TikTok"}
                    {v.format === "carousel" && " · carrousel"}
                  </span>
                  <span className="tabular-nums text-ink">{formatViews(Number(v.views))} vues</span>
                  <span className="tabular-nums">
                    · {counted ? formatEuros(vpost?.earnedCents ?? 0) : paired ? "non comptée (l'autre fait plus)" : formatEuros(0)}
                  </span>
                  <span className="text-[12px] text-ink-faint">
                    · posté {new Date(v.posted_at ?? v.created_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" })}
                  </span>
                </div>
                <p className="mt-1 text-[11.5px] text-ink-faint">
                  {v.status === "rejected" ? `Refusée : ${v.rejected_reason ?? ""}` : v.last_error ? `Erreur : ${v.last_error}` : "OK"}
                  {v.views_checked_at && ` · vues lues le ${new Date(v.views_checked_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}`}
                </p>
                {warnings.map((w) => (
                  <p key={w} className="mt-1 flex items-center gap-1.5 rounded-[8px] bg-red-500/15 px-2 py-1 text-[12px] font-semibold text-red-400">
                    <AlertTriangle className="size-3.5 shrink-0" /> {w}
                  </p>
                ))}
                {v.verified_at && (
                  <p className="mt-1 flex items-center gap-1.5 text-[12px] font-semibold text-emerald-400">
                    <BadgeCheck className="size-3.5 shrink-0" /> Vérifiée le {new Date(v.verified_at).toLocaleDateString("fr-FR")}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <VideoPlayer video={v} />
                  <a href={v.url} target="_blank" rel="noreferrer" className="rounded-full border border-ink/15 px-2.5 py-1 text-[12px] text-ink-muted hover:text-ink">
                    Ouvrir
                  </a>
                  <button
                    type="button"
                    onClick={() => setFormat(v.id, v.format === "carousel" ? "video" : "carousel")}
                    className="rounded-full border border-ink/15 px-2.5 py-1 text-[12px] text-ink-muted hover:text-ink"
                    title="Changer le format (le carrousel est payé moins cher)"
                  >
                    {v.format === "carousel" ? "→ Vidéo" : "→ Carrousel"}
                  </button>
                  {v.platform === "instagram" && (
                    <button type="button" onClick={() => enterViews(v.id, Number(v.views))} className="rounded-full bg-accent px-2.5 py-1 text-[12px] font-semibold text-canvas">
                      Saisir les vues
                    </button>
                  )}
                  {v.status === "active" && (warnings.length > 0 || v.verified_at) && (
                    <button
                      type="button"
                      onClick={() => verifyVideo(v.id, !v.verified_at)}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[12px] font-semibold",
                        v.verified_at ? "border border-ink/15 text-ink-muted hover:text-ink" : "bg-emerald-500 text-canvas"
                      )}
                    >
                      {v.verified_at ? "Annuler la vérif" : "Vérifier"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleVideo(v.id, v.status === "active" ? "rejected" : "active")}
                    className="rounded-full border border-ink/15 px-2.5 py-1 text-[12px] text-ink-muted hover:text-ink"
                  >
                    {v.status === "active" ? "Refuser" : "Réactiver"}
                  </button>
                </div>
              </div>
            );
          })}
          {creator.payouts.length > 0 && (
            <p className="mt-2 text-[12px] text-ink-faint">
              Paiements : {creator.payouts.map((p) => `${formatEuros(p.amount_cents)} le ${new Date(p.created_at).toLocaleDateString("fr-FR")}`).join(" · ")}
            </p>
          )}
        </div>
        <div className="mt-5 border-t border-ink/10 pt-4">
          <button
            type="button"
            onClick={remove}
            className="rounded-full border border-red-400/50 px-4 py-2 text-[13px] font-semibold text-red-400 hover:bg-red-400/10"
          >
            Supprimer le créateur
          </button>
        </div>
        </>
      )}
    </div>
  );
}

const SORTS = {
  due: { label: "À payer", by: (a: CreatorAccount, b: CreatorAccount) => b.dueCents - a.dueCents },
  views7d: { label: "Vues 7 j", by: (a: CreatorAccount, b: CreatorAccount) => creatorStats(b).views7d - creatorStats(a).views7d },
  views: { label: "Vues totales", by: (a: CreatorAccount, b: CreatorAccount) => b.views - a.views },
  recent: { label: "Dernier post", by: (a: CreatorAccount, b: CreatorAccount) => (creatorStats(b).lastPostAt ?? "").localeCompare(creatorStats(a).lastPostAt ?? "") },
} as const;

export function CreatorsTable({ creators }: { creators: CreatorAccount[] }) {
  const [sort, setSort] = useState<keyof typeof SORTS>("due");
  const [query, setQuery] = useState("");
  if (creators.length === 0) {
    return <p className="font-body text-[14px] text-ink-muted">Aucun créateur inscrit pour l&apos;instant. Partage le lien d&apos;inscription.</p>;
  }
  const flagged = creators.flatMap((c) => c.videos.filter((v) => v.status === "active" && !v.verified_at && videoWarnings(v, c.tiktok_handle).length > 0));
  const q = query.trim().toLowerCase().replace(/^@/, "");
  const sorted = [...creators]
    .filter((c) => !q || [c.name, c.tiktok_handle, c.instagram_handle, c.email, c.phone].some((v) => v?.toLowerCase().includes(q)))
    .sort(SORTS[sort].by);
  return (
    <div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="🔍 Chercher un créateur (nom, @TikTok, @Instagram, email, téléphone)"
        className="mb-3 w-full rounded-full border border-ink/15 bg-transparent px-5 py-3 font-body text-[15px] text-ink placeholder:text-ink-faint focus:border-accent/60 focus:outline-none"
      />
      {flagged.length > 0 && (
        <p className="mb-4 flex items-center gap-2 rounded-[12px] border border-red-500/40 bg-red-500/10 px-4 py-3 font-body text-[14px] font-semibold text-red-400">
          <AlertTriangle className="size-4 shrink-0" />
          {flagged.length} vidéo{flagged.length > 1 ? "s" : ""} à vérifier avant de payer (autre compte ou vues suspectes) : ouvre les créateurs marqués en rouge.
        </p>
      )}
      <div className="mb-3 flex flex-wrap items-center gap-2 font-body text-[12.5px]">
        <span className="text-ink-faint">{sorted.length} créateur{sorted.length > 1 ? "s" : ""} · trier par</span>
        {(Object.keys(SORTS) as (keyof typeof SORTS)[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setSort(k)}
            className={cn("rounded-full px-3 py-1.5", sort === k ? "bg-ink text-canvas" : "border border-ink/15 text-ink-muted")}
          >
            {SORTS[k].label}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        {sorted.length === 0 && <p className="font-body text-[14px] text-ink-muted">Aucun créateur ne correspond à « {query} ».</p>}
        {sorted.map((c) => (
          <CreatorCard key={c.id} creator={c} />
        ))}
      </div>
    </div>
  );
}
