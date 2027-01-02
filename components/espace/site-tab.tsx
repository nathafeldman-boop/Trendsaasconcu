"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Check, ExternalLink, Globe, Loader2, Lock, Monitor, RefreshCw, Smartphone, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PromptBlock, TabHeader } from "@/components/espace/kit";
import { AskCoach, GoTo } from "@/components/espace/shortcuts";
import { HostingCard } from "@/components/espace/hosting-card";
import { DomainGuide } from "@/components/espace/domain-guide";
import type { Advice } from "@/lib/audience/types";
import type { HostedSite } from "@/lib/hosting/types";
import type { Check as SiteCheck, SiteState } from "@/lib/site/types";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/track";

const STALE_MS = 12 * 60 * 60 * 1000;
const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const when = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/** The member's site inside their space: live preview, what is missing, what changed, and the domain. */
export function SiteTab({ initial, coach, hosting = false, initialHosted = null }: { initial: SiteState | null; coach: boolean; /** Our hosting is open. */ hosting?: boolean; initialHosted?: HostedSite | null }) {
  const [hosted, setHosted] = useState(initialHosted);
  const [site, setSite] = useState(initial);
  const [editing, setEditing] = useState(!initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function send(url?: string) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/site", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(url === undefined ? {} : { url }) });
      const data = await res.json();
      if (!res.ok || !data.site) return setMessage(data.message ?? "Ça n'a pas marché, réessaie.");
      setSite(data.site);
      setEditing(false);
    } catch {
      setMessage("Erreur réseau, réessaie.");
    } finally {
      setBusy(false);
    }
  }

  // Read again when they come back after a while, to show what changed.
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current || !initial) return;
    asked.current = true;
    if (!initial.checkedAt || Date.now() - Date.parse(initial.checkedAt) > STALE_MS) queueMicrotask(() => void send());
  }, [initial]);

  const report = site?.report;
  const todo = report?.checks.filter((c) => c.tone !== "ok") ?? [];
  const good = report?.checks.filter((c) => c.tone === "ok") ?? [];

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-7 px-4 pb-8 pt-2 sm:px-8 sm:py-8 lg:px-12 lg:py-12">
      <TabHeader
        eyebrow="Mon site"
        title={site ? "Ton site, en direct." : hosting ? "Mets ton site en ligne." : "Mets le lien de ton site."}
        sub={site ? "Ce que voient tes visiteurs, ce qui manque et ce qui a changé depuis la dernière fois." : "On l'affiche ici, on vérifie tout ce qui peut faire partir un visiteur, et on te dit quoi corriger."}
      >
        {site && !editing && (
          <button type="button" onClick={() => send()} disabled={busy} className="flex items-center gap-2 self-start rounded-full border border-ink/12 px-4 py-2 font-body text-[13px] text-ink-muted hover:text-ink disabled:opacity-50 sm:self-auto">
            <RefreshCw className={cn("size-3.5", busy && "animate-spin")} /> Relire mon site
          </button>
        )}
      </TabHeader>

      {hosting && (
        <HostingCard
          hosted={hosted}
          onPublished={(next, read) => {
            setHosted(next);
            if (read) {
              setSite(read);
              setEditing(false);
            }
          }}
        />
      )}
      {editing && hosting && !hosted?.publishedAt && <p className="-mb-3 font-body text-[15px] text-ink-muted">Ton site est déjà en ligne ailleurs ? Mets juste son lien.</p>}
      {editing && (site || !hosted?.publishedAt) && <LinkForm current={site?.url ?? ""} busy={busy} onSave={send} onCancel={site ? () => setEditing(false) : undefined} />}
      {message && <p className="font-body text-[14px] text-red-400">{message}</p>}

      {site && !editing && (
        <>
          {report && !report.reachable ? (
            <div className="rounded-[22px] border border-amber-300/30 bg-amber-300/[0.07] p-6">
              <p className="flex items-center gap-2 font-display text-[19px] font-semibold text-ink"><AlertTriangle className="size-5 text-amber-300" /> {host(site.url)} ne s&apos;ouvre pas</p>
              <p className="mt-2 max-w-xl font-body text-[14.5px] leading-relaxed text-ink-muted">{report.problem}</p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2"><ChangeLink onClick={() => setEditing(true)} /><AskCoach question={`Mon site ${site.url} ne s'ouvre pas. Voici ce que je vois : `} /></div>
            </div>
          ) : (
            <Preview key={site.url + site.checkedAt} site={site} onChange={() => setEditing(true)} />
          )}

          {report?.reachable && (
            <div className="grid items-start gap-9 lg:grid-cols-[1.35fr_1fr]">
              <section>
                <h2 className="font-display text-[22px] font-semibold text-ink">{todo.length ? `${todo.length} chose${todo.length > 1 ? "s" : ""} à corriger` : "Tout ce qu'on vérifie est bon"}</h2>
                <div className="mt-4 flex flex-col divide-y divide-ink/8">{todo.map((c) => <Fix key={c.id} check={c} />)}</div>
                {good.length > 0 && (
                  <ul className={cn("flex flex-wrap gap-x-5 gap-y-2", todo.length ? "mt-5 border-t border-ink/8 pt-5" : "mt-4")}>
                    {good.map((c) => <li key={c.id} title={c.text} className="flex items-center gap-1.5 font-body text-[13.5px] text-ink-muted"><Check className="size-4 text-success" strokeWidth={3} /> {c.title}</li>)}
                  </ul>
                )}
              </section>
              <History site={site} />
            </div>
          )}
          {report?.reachable && <AdviceCard advice={site.advice} onAdvice={(advice) => setSite((s) => (s ? { ...s, advice } : s))} coach={coach} />}
        </>
      )}

      <DomainGuide known={site && !/\.(netlify\.app|vercel\.app|lovable\.app|replit\.app)$/.test(host(site.url)) ? host(site.url).split("/")[0] : ""} />
    </div>
  );
}

function ChangeLink({ onClick }: { onClick: () => void }) {
  return <button type="button" onClick={onClick} className="font-body text-[13.5px] text-ink-muted underline-offset-4 hover:text-ink hover:underline">Changer le lien</button>;
}

function LinkForm({ current, busy, onSave, onCancel }: { current: string; busy: boolean; onSave: (url: string) => void; onCancel?: () => void }) {
  const [url, setUrl] = useState(current);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (url.trim()) onSave(url.trim());
      }}
      className="relative overflow-hidden rounded-[26px] border border-accent/30 bg-accent/[0.07] p-5 sm:p-8"
    >
      <label htmlFor="site-url" className="font-display text-[20px] font-semibold text-ink">L&apos;adresse de ton site</label>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <span className="flex h-14 min-w-0 shrink-0 items-center gap-3 sm:flex-1 sm:shrink rounded-full border border-ink/15 bg-canvas px-5 focus-within:border-accent">
          <Globe className="size-5 shrink-0 text-ink-faint" />
          <input id="site-url" value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" autoCapitalize="none" autoCorrect="off" placeholder="mon-saas.vercel.app" className="min-w-0 flex-1 bg-transparent font-body text-[16px] text-ink outline-none placeholder:text-ink-faint" />
        </span>
        <Button showArrow={false} disabled={busy || !url.trim()} className="h-14">{busy ? <Loader2 className="size-5 animate-spin" /> : "Afficher mon site"}</Button>
      </div>
      <p className="mt-3 font-body text-[13.5px] leading-relaxed text-ink-muted">L&apos;adresse Vercel, Netlify, Lovable ou Replit suffit. Tu mettras ton nom de domaine après.</p>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
        <GoTo href="/espace#etape-deploy">Mon site n&apos;est pas encore en ligne</GoTo>
        {onCancel && <button type="button" onClick={onCancel} className="font-body text-[13.5px] text-ink-faint hover:text-ink">Annuler</button>}
      </div>
    </form>
  );
}

const SIZES = { pc: { w: 1280, h: 760 }, tel: { w: 390, h: 760 } } as const;

/** The real site in a browser window or a phone; its sharing image when it refuses to be framed. */
export function Preview({ site, onChange }: { site: SiteState; onChange: () => void }) {
  const [mode, setMode] = useState<keyof typeof SIZES>("pc");
  const [loaded, setLoaded] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const report = site.report;
  const url = report?.url ?? site.url;
  const size = SIZES[mode];
  const shown = mode === "pc" ? width : Math.min(330, width - 24);
  const scale = shown / size.w;
  const height = Math.max(250, size.h * scale);
  const frame = report?.embeddable !== false && width > 0 && (
    <iframe
      key={mode}
      src={url}
      title="Aperçu de ton site"
      sandbox="allow-scripts allow-same-origin allow-forms"
      referrerPolicy="no-referrer"
      loading="lazy"
      onLoad={() => setLoaded(true)}
      style={{ width: size.w, height: scale ? height / scale : size.h, transform: `scale(${scale})` }}
      className={cn("absolute left-0 top-0 origin-top-left border-0 bg-white transition-opacity duration-500", loaded ? "opacity-100" : "opacity-0")}
    />
  );
  const inside = frame || (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 overflow-hidden bg-canvas p-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- any address, chosen by the member */}
      {report?.image && <img src={report.image} alt="" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover opacity-35" />}
      <p className="relative max-w-md font-display text-[22px] font-semibold leading-tight text-ink">{report?.h1 ?? report?.title ?? host(url)}</p>
      {report?.embeddable === false && <p className="relative max-w-sm font-body text-[13.5px] text-ink-muted">Ton site refuse d&apos;être affiché dans une autre page. C&apos;est un réglage de sécurité, pas un souci.</p>}
      <a href={url} target="_blank" rel="noopener noreferrer" className="relative inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 font-body text-[14px] font-semibold text-canvas">Ouvrir mon site <ExternalLink className="size-4" /></a>
    </div>
  );

  return (
    <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex rounded-full border border-ink/12 p-1" role="group" aria-label="Taille de l'aperçu">
          {([["pc", Monitor, "Ordinateur"], ["tel", Smartphone, "Téléphone"]] as const).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => {
                if (mode === id) return;
                setLoaded(false);
                setMode(id);
                track("site_preview_size", { size: id });
              }}
              className={cn("flex h-9 items-center gap-2 rounded-full px-3.5 font-body text-[13px] font-medium", mode === id ? "bg-ink text-canvas" : "text-ink-muted hover:text-ink")}
            >
              <Icon className="size-4" /> <span className="max-[380px]:sr-only">{label}</span>
            </button>
          ))}
        </div>
        <ChangeLink onClick={onChange} />
      </div>

      <div className="relative rounded-[24px] bg-[radial-gradient(120%_90%_at_50%_0%,rgba(74,116,201,0.38),rgba(51,92,171,0.08)_60%,transparent)] p-3 sm:p-7">
        <div ref={box} className="w-full">
          {mode === "pc" ? (
            <div className="overflow-hidden rounded-[14px] border border-ink/15 bg-canvas shadow-[0_40px_90px_-40px_rgba(0,0,0,0.95)]">
              <div className="flex h-11 items-center gap-3 border-b border-ink/10 bg-canvas-raised px-3.5">
                <span aria-hidden className="flex gap-1.5">{["#ff5f57", "#febc2e", "#28c840"].map((c) => <span key={c} className="size-2.5 rounded-full" style={{ background: c }} />)}</span>
                <span className="mx-auto flex h-7 min-w-0 max-w-[440px] flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-canvas px-3 font-body text-[12.5px] text-ink-muted">
                  {url.startsWith("https") && <Lock className="size-3 shrink-0" />} <span className="truncate">{host(url)}</span>
                </span>
                <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Ouvrir mon site" className="flex size-8 items-center justify-center text-ink-muted hover:text-ink"><ExternalLink className="size-4" /></a>
              </div>
              <div className="relative overflow-hidden" style={{ height }}>{!loaded && frame && <Loading />}{inside}</div>
            </div>
          ) : (
            <div className="mx-auto overflow-hidden rounded-[44px] border-[7px] border-black bg-black shadow-[0_0_0_1.5px_rgba(255,255,255,0.22),0_40px_90px_-30px_rgba(0,0,0,0.95)]" style={{ width: Math.max(0, shown) + 14 }}>
              <div className="relative overflow-hidden rounded-[36px] bg-canvas" style={{ height }}>{!loaded && frame && <Loading />}{inside}</div>
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
}

function Loading() {
  return <div className="absolute inset-0 flex items-center justify-center gap-2.5 font-body text-[14px] text-ink-muted"><Loader2 className="size-5 animate-spin" /> Ton site arrive…</div>;
}

export function Fix({ check }: { check: SiteCheck }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="py-4 first:pt-0">
      <div className="flex gap-3">
        <AlertTriangle className={cn("mt-0.5 size-5 shrink-0", check.tone === "bad" ? "text-red-400" : check.tone === "ok" ? "hidden" : "text-amber-300")} />
        {check.tone === "ok" && <Check className="mt-0.5 size-5 shrink-0 text-success" strokeWidth={3} />}
        <div className="min-w-0 flex-1">
          <p className="break-words font-body text-[15.5px] font-semibold leading-snug text-ink">{check.title}</p>
          <p className="mt-0.5 font-body text-[14px] leading-relaxed text-ink-muted">{check.text}</p>
          {check.prompt && !open && <button type="button" onClick={() => setOpen(true)} className="mt-2 font-body text-[13.5px] font-medium text-accent-light hover:underline">Corriger avec mon IA</button>}
        </div>
      </div>
      {check.prompt && open && <div className="mt-3"><PromptBlock label="À coller dans ton outil" text={check.prompt} /></div>}
    </div>
  );
}

function History({ site }: { site: SiteState }) {
  return (
    <section>
      <h2 className="font-display text-[22px] font-semibold text-ink">Ce qui a changé</h2>
      {site.history.length === 0 ? (
        <p className="mt-3 font-body text-[14px] leading-relaxed text-ink-muted">Rien pour l&apos;instant. Dès que tu modifies ton site, on note ici ce qu&apos;un visiteur voit de différent.</p>
      ) : (
        <ol className="mt-4 flex flex-col gap-5">
          {site.history.slice(0, 5).map((h) => (
            <li key={h.at} className="border-l-2 border-ink/12 pl-4">
              <p className="font-body text-[13px] font-medium capitalize text-ink-faint">{when(h.at)}</p>
              <ul className="mt-1.5 flex flex-col gap-1.5">{h.changes.map((c, i) => <li key={i} className="break-words font-body text-[14px] leading-snug text-ink">{c}</li>)}</ul>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function AdviceCard({ advice, onAdvice, coach }: { advice: Advice | null; onAdvice: (a: Advice) => void; coach: boolean }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  // Once a day: the button comes back the next time the page opens.
  async function ask() {
    setBusy(true);
    setNote(null);
    try {
      const data = await (await fetch("/api/site/conseil", { method: "POST" })).json();
      if (data.advice) onAdvice(data.advice);
      track("site_advice", { ok: Boolean(data.advice) });
      setNote(data.advice ? null : (data.message ?? "L'analyse n'a pas marché."));
    } catch {
      setNote("Erreur réseau, réessaie.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="rounded-[26px] border border-accent/25 bg-accent/[0.06] p-5 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-[22px] font-semibold text-ink">L&apos;avis de l&apos;IA sur tes textes</h2>
          <p className="mt-1 font-body text-[14px] text-ink-muted">Elle lit ta page comme un inconnu et te donne 3 corrections prêtes à coller. Une fois par jour.</p>
        </div>
        <Button size="sm" showArrow={false} onClick={ask} disabled={busy} className="shrink-0 self-start sm:self-auto">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <><Sparkles className="-mt-0.5 mr-1.5 inline size-4" />{advice ? "Nouvel avis" : "Analyser ma page"}</>}
        </Button>
      </div>
      {note && <p className="mt-4 font-body text-[14px] text-ink-muted">{note}</p>}
      {advice && (
        <div className="mt-6">
          <p className="max-w-2xl font-body text-[15.5px] leading-relaxed text-ink">{advice.constat}</p>
          <div className="mt-5 flex flex-col divide-y divide-ink/8">
            {advice.actions.map((a) => <Fix key={a.titre} check={{ id: a.titre, tone: "warn", title: a.titre, text: a.pourquoi, prompt: a.prompt }} />)}
          </div>
          {coach && <AskCoach question="Regarde mon site et dis-moi quoi améliorer en premier pour que plus de gens s'inscrivent." className="mt-4">En parler avec le coach</AskCoach>}
        </div>
      )}
    </section>
  );
}
