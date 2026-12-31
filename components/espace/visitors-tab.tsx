"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Plus, RefreshCw, Sparkles, TriangleAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyButton, PromptBlock, TabHeader } from "@/components/espace/kit";
import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/track";
import {
  biggestLeak,
  countryLabel,
  DEVICES,
  MAX_STEPS,
  percent,
  percentLabel,
  PERIODS,
  sourceLabel,
  stepLabel,
  type Advice,
  type FunnelStep,
  type Report,
  type Stats,
} from "@/lib/audience/types";
import { AskCoach, GoTo } from "@/components/espace/shortcuts";

const count = (n: number) => n.toLocaleString("fr-FR");
const people = (n: number) => `${count(n)} visiteur${n > 1 ? "s" : ""}`;

export function VisitorsTab({ initial, failed, database }: { initial: Stats | null; failed: boolean; database: string }) {
  const [stats, setStats] = useState(initial);
  const [days, setDays] = useState(initial?.days ?? 7);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(failed ? "Tes chiffres ne se chargent pas pour l'instant. Réessaie dans un moment." : null);
  const [setup, setSetup] = useState(false);
  const connected = !!stats?.site.connected;

  async function load(period = days, quiet = false) {
    if (!quiet) setBusy(true);
    try {
      const res = await fetch(`/api/audience?jours=${period}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error();
      setStats(data.stats);
      setError(null);
    } catch {
      if (!quiet) setError("Tes chiffres ne se chargent pas. Réessaie dans un moment.");
    } finally {
      if (!quiet) setBusy(false);
    }
  }

  // Waiting for the first visit: look often, for ten minutes. Then once a
  // minute, only while the tab is on screen.
  const refresh = useRef(load);
  useEffect(() => {
    refresh.current = load;
  });
  const hasSite = !!stats;
  useEffect(() => {
    if (!hasSite) return;
    const started = Date.now();
    const id = window.setInterval(
      () => {
        if (document.visibilityState !== "visible") return;
        if (!connected && Date.now() - started > 10 * 60_000) return;
        void refresh.current(undefined, true);
      },
      connected ? 60_000 : 6_000
    );
    return () => window.clearInterval(id);
  }, [hasSite, connected]);

  const wasConnected = useRef(connected);
  useEffect(() => {
    if (connected && !wasConnected.current) track("stats_connected");
    wasConnected.current = connected;
  }, [connected]);

  async function save(body: Record<string, unknown>) {
    const res = await fetch("/api/audience", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, days }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok || !data?.stats) return (data?.message as string) ?? "Pas enregistré, réessaie.";
    setStats(data.stats);
    return null;
  }

  return (
    <div className="mx-auto flex max-w-[1000px] flex-col gap-6 px-4 pb-8 pt-2 sm:px-8 sm:py-8 lg:px-12 lg:py-12">
      <TabHeader
        eyebrow="Visiteurs"
        title={connected ? "Où sont tes visiteurs." : "Vois où tu perds tes visiteurs."}
        sub={
          connected
            ? `Les visites de ${stats!.site.domain}, étape par étape.`
            : "Branche ton site une fois : tu vois d'où viennent les gens, où ils cliquent et à quelle étape ils partent."
        }
      >
        {connected && (
          <button
            type="button"
            onClick={() => load()}
            disabled={busy}
            className="flex items-center gap-2 self-start rounded-full border border-ink/12 px-4 py-2 font-body text-[13px] text-ink-muted transition-colors hover:border-accent/40 hover:text-ink disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw className={cn("size-3.5", busy && "animate-spin")} /> Actualiser
          </button>
        )}
      </TabHeader>

      {error && <p className="font-body text-[14px] text-red-400">{error}</p>}

      {(!connected || setup) && !(failed && !stats) && (
        <>
          <Connect stats={stats} database={database} onSave={save} onClose={connected ? () => setSetup(false) : undefined} />
          <div className="flex flex-wrap gap-x-5 gap-y-2.5">
            <AskCoach question="Je n'arrive pas à brancher les statistiques SaaSFounder sur mon site. Voici ce que je vois : ">Ça ne marche pas ? Demande au coach</AskCoach>
            {!connected && <GoTo href="/espace#guide">Mon site n&apos;est pas encore en ligne</GoTo>}
          </div>
        </>
      )}

      {connected && stats && (
        <>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Période">
            {PERIODS.map((p) => (
              <button
                key={p.days}
                type="button"
                aria-pressed={days === p.days}
                onClick={() => {
                  setDays(p.days);
                  void load(p.days);
                }}
                className={cn(
                  "rounded-full px-4 py-2 font-body text-[13px] font-medium transition-colors",
                  days === p.days ? "bg-ink text-canvas" : "border border-ink/12 text-ink-muted hover:text-ink"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className={cn("flex flex-col gap-6 transition-opacity", busy && "opacity-50")}>
            <Live report={stats.report} />
            <Numbers stats={stats} />
            <Funnel key={JSON.stringify(stats.steps)} stats={stats} onSave={(funnel) => save({ funnel })} />
            <AdviceCard advice={stats.advice} onAdvice={(advice) => setStats((s) => (s ? { ...s, advice } : s))} />
            <Days days={stats.report.days} />
            <div className="grid gap-6 md:grid-cols-2">
              <Ranking
                title="Pages vues"
                note="Entre parenthèses : ceux qui sont partis depuis cette page."
                rows={stats.report.pages.map((p) => ({ name: p.path === "/" ? "Page d'accueil" : p.path, n: p.n, extra: p.leave ? `(${count(p.leave)})` : undefined }))}
              />
              <Ranking title="Boutons cliqués" rows={stats.report.clicks} empty="Aucun clic sur la période." />
              <Ranking title="D'où ils viennent" rows={stats.report.sources.map((s) => ({ ...s, name: sourceLabel(s.name) }))} />
              <Ranking
                title="Appareils et pays"
                rows={[
                  ...stats.report.devices.map((d) => ({ ...d, name: DEVICES[d.name] ?? d.name })),
                  ...stats.report.countries.slice(0, 5).map((c) => ({ ...c, name: countryLabel(c.name) })),
                ]}
              />
              {stats.report.events.length > 0 && <Ranking title="Actions envoyées par ton site" rows={stats.report.events} />}
            </div>
            <Journeys journeys={stats.report.journeys} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 font-body text-[12.5px] text-ink-faint">
            <span>
              {count(stats.usage.used)} actions enregistrées ce mois-ci sur {count(stats.usage.quota)} incluses · gardées 90 jours
            </span>
            {!setup && (
              <button type="button" onClick={() => setSetup(true)} className="underline underline-offset-2 hover:text-ink">
                Revoir le code ou changer d&apos;adresse
              </button>
            )}
          </div>
          {stats.usage.quota > 0 && stats.usage.used >= stats.usage.quota * 0.95 && (
            <p className="font-body text-[13px] text-amber-300">
              Tu arrives au maximum inclus ce mois-ci : au-delà, les nouvelles visites ne sont plus comptées jusqu&apos;au 1er du mois prochain.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function Card({ title, note, action, children, className }: { title?: string; note?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("glass-panel min-w-0 rounded-[22px] p-5 sm:p-6", className)}>
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className="font-display text-[18px] font-semibold text-ink">{title}</h2>
          {action}
        </div>
      )}
      {note && <p className="mt-1 font-body text-[13px] text-ink-muted">{note}</p>}
      {children}
    </section>
  );
}

// ───────────────────────── connecting the site

function Connect({
  stats,
  database,
  onSave,
  onClose,
}: {
  stats: Stats | null;
  database: string;
  onSave: (body: Record<string, unknown>) => Promise<string | null>;
  onClose?: () => void;
}) {
  const [domain, setDomain] = useState(stats?.site.domain ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [manual, setManual] = useState(false);
  const site = stats?.site;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const problem = await onSave({ domain });
    setSaving(false);
    setMessage(problem);
    if (!problem) track("stats_site_added");
  }

  const tag = site ? `<script defer src="${SITE_URL}/s.js" data-site="${site.key}"></script>` : "";
  const prompt = `Ajoute les statistiques SaaSFounder à mon site.

1. Mets ce script sur toutes les pages, dans le <head> :
${tag}
Si le site est en Next.js, mets-le dans app/layout.tsx avec next/script : <Script src="${SITE_URL}/s.js" data-site="${site?.key ?? ""}" strategy="afterInteractive" />

2. Quand un compte est créé avec succès, appelle dans le navigateur : window.saasfounder?.("inscription")
3. Quand un paiement est réussi (page de retour après le paiement), appelle une seule fois : window.saasfounder?.("paiement")
Si le site n'a ni compte ni paiement, saute ces deux étapes.

4. Si le site a une Content-Security-Policy, autorise ${SITE_URL} dans script-src et ${database} dans connect-src.
5. Ajoute cette phrase à la politique de confidentialité si elle existe : « Nous mesurons les visites (pages vues, clics, provenance) avec SaaSFounder, avec un identifiant aléatoire, sans nom ni email. Ces données sont effacées après 90 jours. »

N'envoie jamais de nom, d'email ou de texte écrit par un visiteur. Ne change rien d'autre au site, puis mets-le en ligne.`;

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <h2 className="font-display text-[20px] font-semibold text-ink">1. L&apos;adresse de ton site</h2>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Fermer" className="text-ink-faint hover:text-ink">
            <X className="size-5" />
          </button>
        )}
      </div>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="flex-1">
          <span className="sr-only">Adresse de ton site</span>
          <input
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="monsite.fr"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            className="h-[52px] w-full rounded-full border border-ink/12 bg-ink/[0.03] px-5 font-body text-[15px] text-ink outline-none placeholder:text-ink-faint focus:border-accent/60"
          />
        </label>
        <Button type="submit" showArrow={false} variant={site ? "secondary" : "primary"} disabled={saving || !domain.trim() || domain.trim() === site?.domain}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : site ? "Changer" : "Continuer"}
        </Button>
      </form>
      {message && <p className="mt-3 font-body text-[13px] text-red-400">{message}</p>}

      {site && (
        <>
          <h2 className="mt-8 font-display text-[20px] font-semibold text-ink">2. Colle ça à l&apos;IA qui code ton site</h2>
          <p className="mb-4 mt-1 font-body text-[14px] text-ink-muted">Claude, Lovable, Replit : elle pose le code au bon endroit toute seule.</p>
          <PromptBlock label="Prompt stats" text={prompt} />
          <button type="button" onClick={() => setManual((v) => !v)} className="mt-3 font-body text-[13px] text-ink-muted underline underline-offset-2 hover:text-ink">
            {manual ? "Cacher le code" : "Je préfère coller le code moi-même"}
          </button>
          {manual && (
            <div className="mt-3 flex items-start gap-3 rounded-[14px] border border-ink/10 bg-black/40 p-4">
              <code className="min-w-0 flex-1 break-all font-mono text-[12.5px] leading-relaxed text-ink/90">{tag}</code>
              <CopyButton text={tag} label="Code stats" />
            </div>
          )}

          <h2 className="mt-8 font-display text-[20px] font-semibold text-ink">3. Ouvre ton site une fois</h2>
          {site.connected ? (
            <p className="mt-2 font-body text-[14px] text-success">Ton site est branché.</p>
          ) : (
            <p className="mt-2 flex items-center gap-2.5 font-body text-[14px] text-ink-muted" role="status">
              <Loader2 className="size-4 shrink-0 animate-spin text-accent-light" /> On attend la première visite de {site.domain}. Cette page se met à jour toute seule.
            </p>
          )}
          {site.otherHost && (
            <p className="mt-3 flex items-start gap-2 rounded-[14px] border border-amber-300/30 bg-amber-300/10 p-3 font-body text-[13px] text-amber-200">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <span>
                {/^(localhost|127\.|192\.168\.|\[)/.test(site.otherHost)
                  ? `Le code marche sur ton ordinateur (${site.otherHost}). Mets maintenant ton site en ligne : seules les visites de ${site.domain} sont comptées.`
                  : `Le code tourne sur ${site.otherHost}, pas sur ${site.domain}. Si c'est ta vraie adresse, change-la à l'étape 1.`}
              </span>
            </p>
          )}
        </>
      )}
    </Card>
  );
}

// ───────────────────────── numbers

function Live({ report }: { report: Report }) {
  const total = report.live.reduce((sum, l) => sum + l.n, 0);
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="flex items-center gap-2.5 font-body text-[15px] text-ink">
          <span className="relative flex size-2.5">
            {total > 0 && <span className="absolute inset-0 animate-ping rounded-full bg-success/60" />}
            <span className={cn("relative size-2.5 rounded-full", total > 0 ? "bg-success" : "bg-ink/25")} />
          </span>
          {total > 0 ? `${people(total)} en ce moment` : "Personne sur ton site en ce moment"}
        </p>
        <ul className="flex flex-wrap gap-2">
          {report.live.map((l) => (
            <li key={l.path} className="max-w-full truncate rounded-full border border-ink/12 px-3 py-1.5 font-body text-[12.5px] text-ink-muted">
              <strong className="font-semibold text-ink">{l.n}</strong> sur {l.path === "/" ? "l'accueil" : l.path}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function Numbers({ stats }: { stats: Stats }) {
  const { report, funnel } = stats;
  const change = report.before > 0 ? Math.round(((report.visitors - report.before) / report.before) * 100) : null;
  const counts = funnel?.counts ?? [];
  const tiles = [
    {
      label: "Visiteurs",
      value: count(report.visitors),
      hint: change === null ? "pas de période d'avant à comparer" : `${change >= 0 ? "+" : "−"}${Math.abs(change)} % par rapport à la période d'avant`,
    },
    { label: "Pages vues", value: count(report.views), hint: report.visitors ? `${(report.views / report.visitors).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} par visiteur` : undefined },
    { label: "Partis tout de suite", value: `${percent(report.single, report.visitors)} %`, hint: "une seule page, aucun clic" },
    { label: "Vont au bout du funnel", value: counts.length ? percentLabel(counts[counts.length - 1], counts[0]) : "–", hint: counts.length ? people(counts[counts.length - 1]) : "funnel à régler" },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className="glass-panel rounded-[20px] p-4 sm:p-5">
          <dt className="font-body text-[13px] text-ink-muted">{t.label}</dt>
          <dd className="mt-1.5 font-display text-[28px] font-semibold leading-none text-ink">{t.value}</dd>
          {t.hint && <dd className="mt-2 font-body text-[12px] leading-snug text-ink-faint">{t.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

// ───────────────────────── funnel

function Funnel({ stats, onSave }: { stats: Stats; onSave: (steps: FunnelStep[]) => Promise<string | null> }) {
  const [editing, setEditing] = useState(false);
  const { steps, funnel, saved } = stats;
  const counts = funnel?.counts ?? [];
  const leak = biggestLeak(counts);

  return (
    <Card
      title="Ton funnel"
      note={saved ? undefined : "On a deviné ces étapes d'après tes visites. Règle-les pour qu'elles collent à ton site."}
      action={
        !editing && (
          <button type="button" onClick={() => setEditing(true)} className="rounded-full border border-ink/12 px-4 py-2 font-body text-[13px] text-ink-muted transition-colors hover:border-accent/40 hover:text-ink">
            Choisir les étapes
          </button>
        )
      }
    >
      {editing ? (
        <FunnelEditor stats={stats} onSave={onSave} onClose={() => setEditing(false)} />
      ) : counts.length ? (
        <>
          {leak && counts[0] >= 10 && (
            <p className="mt-4 rounded-[14px] border border-red-400/25 bg-red-400/[0.07] p-3.5 font-body text-[14px] leading-snug text-ink">
              Ta plus grosse fuite : <strong className="font-semibold">{people(leak.lost)}</strong> sur {count(counts[leak.index - 1])} s&apos;arrêtent avant « {stepLabel(steps[leak.index])} ».
            </p>
          )}
          <ol className="mt-5 flex flex-col gap-4">
            {steps.map((step, i) => {
              const lost = i ? counts[i - 1] - counts[i] : 0;
              return (
                <li key={i}>
                  <div className="flex items-baseline justify-between gap-4 font-body text-[14px]">
                    <span className="min-w-0 truncate text-ink">
                      <span className="mr-2 text-ink-faint">{i + 1}.</span>
                      {stepLabel(step)}
                    </span>
                    <span className="shrink-0 tabular-nums text-ink">
                      {count(counts[i])} <span className="text-ink-faint">· {percentLabel(counts[i], counts[0])}</span>
                    </span>
                  </div>
                  <div className="mt-2 h-3.5 rounded-r-[4px] bg-ink/[0.06]">
                    <div className="h-full rounded-r-[4px] bg-accent-light transition-[width] duration-500" style={{ width: `${counts[0] ? (counts[i] / counts[0]) * 100 : 0}%` }} />
                  </div>
                  {i > 0 && lost > 0 && (
                    <p className={cn("mt-1.5 font-body text-[12.5px]", leak?.index === i ? "text-red-400" : "text-ink-faint")}>
                      {count(lost)} {lost > 1 ? "partis" : "parti"} juste avant ({percent(lost, counts[i - 1])} %)
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
          {funnel && funnel.sources.length > 1 && (
            <table className="mt-7 w-full border-t border-ink/8 font-body text-[13.5px]">
              <thead>
                <tr className="text-left text-[12px] text-ink-faint">
                  <th className="py-3 font-normal">Provenance</th>
                  <th className="py-3 text-right font-normal">Au début</th>
                  <th className="py-3 text-right font-normal">Au bout</th>
                </tr>
              </thead>
              <tbody>
                {funnel.sources.map((s) => (
                  <tr key={s.name} className="border-t border-ink/8 tabular-nums text-ink">
                    <td className="max-w-0 truncate py-2.5 pr-3">{sourceLabel(s.name)}</td>
                    <td className="w-20 py-2.5 text-right">{count(s.n)}</td>
                    <td className="w-28 py-2.5 text-right">
                      {count(s.done)} <span className="text-ink-faint">({percentLabel(s.done, s.n)})</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      ) : (
        <p className="mt-4 font-body text-[14px] text-ink-muted">Choisis au moins 2 étapes, par exemple : arrive sur ton site, puis voit tes tarifs.</p>
      )}
    </Card>
  );
}

function FunnelEditor({ stats, onSave, onClose }: { stats: Stats; onSave: (steps: FunnelStep[]) => Promise<string | null>; onClose: () => void }) {
  const { report } = stats;
  const [steps, setSteps] = useState<FunnelStep[]>(stats.steps);
  const [page, setPage] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const known: FunnelStep[] = [
    { t: "v", v: "" },
    ...report.pages.map((p): FunnelStep => ({ t: "p", v: p.path })),
    ...report.events.map((e): FunnelStep => ({ t: "e", v: e.name })),
    ...report.clicks.map((c): FunnelStep => ({ t: "c", v: c.name })),
  ];
  const left = known.filter((k) => !steps.some((s) => s.t === k.t && s.v === k.v));
  const add = (step: FunnelStep) => setSteps((all) => (all.length < MAX_STEPS && !all.some((s) => s.t === step.t && s.v === step.v) ? [...all, step] : all));
  const move = (from: number, to: number) =>
    setSteps((all) => {
      const next = [...all];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });

  function addPage(e: React.FormEvent) {
    e.preventDefault();
    const path = page.trim().replace(/^https?:\/\/[^/]+/, "").replace(/[?#].*$/, "");
    if (!path) return;
    const clean = `/${path.replace(/^\/+/, "")}`;
    add({ t: "p", v: (clean.length > 1 ? clean.replace(/\/+$/, "") : clean).slice(0, 80) });
    setPage("");
  }

  async function save() {
    setSaving(true);
    const problem = await onSave(steps);
    setSaving(false);
    setMessage(problem);
    if (!problem) {
      track("stats_funnel_saved", { steps: steps.length });
      onClose();
    }
  }

  return (
    <div className="mt-4">
      <p className="font-body text-[13px] text-ink-muted">Dans l&apos;ordre, de l&apos;arrivée au paiement.</p>
      <ol className="mt-3 flex flex-col gap-2">
        {steps.map((step, i) => (
          <li key={`${step.t}${step.v}`} className="flex items-center gap-1 rounded-[12px] border border-ink/12 py-1.5 pl-4 pr-1.5 font-body text-[14px] text-ink">
            <span className="min-w-0 flex-1 truncate">
              <span className="mr-2 text-ink-faint">{i + 1}.</span>
              {stepLabel(step)}
            </span>
            <IconButton label="Monter" disabled={i === 0} onClick={() => move(i, i - 1)} icon={ArrowUp} />
            <IconButton label="Descendre" disabled={i === steps.length - 1} onClick={() => move(i, i + 1)} icon={ArrowDown} />
            <IconButton label="Retirer" onClick={() => setSteps((all) => all.filter((_, j) => j !== i))} icon={X} />
          </li>
        ))}
      </ol>

      {steps.length < MAX_STEPS && (
        <>
          <p className="mt-5 font-body text-[13px] text-ink-muted">Ajouter une étape vue sur ton site :</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {left.slice(0, 24).map((step) => (
              <button
                key={`${step.t}${step.v}`}
                type="button"
                onClick={() => add(step)}
                className="flex max-w-full items-center gap-1.5 rounded-full border border-ink/12 px-3 py-1.5 font-body text-[13px] text-ink-muted transition-colors hover:border-accent/40 hover:text-ink"
              >
                <Plus className="size-3.5 shrink-0" />
                <span className="truncate">{stepLabel(step)}</span>
              </button>
            ))}
          </div>
          <form onSubmit={addPage} className="mt-3 flex gap-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Une autre page</span>
              <input
                value={page}
                onChange={(e) => setPage(e.target.value)}
                placeholder="Une autre page : /tarifs"
                autoCapitalize="none"
                autoCorrect="off"
                className="h-10 w-full rounded-full border border-ink/12 bg-ink/[0.03] px-4 font-body text-[14px] text-ink outline-none placeholder:text-ink-faint focus:border-accent/60"
              />
            </label>
            <Button type="submit" size="sm" variant="secondary" showArrow={false} disabled={!page.trim()}>
              Ajouter
            </Button>
          </form>
        </>
      )}

      {message && <p className="mt-3 font-body text-[13px] text-red-400">{message}</p>}
      <div className="mt-5 flex items-center gap-4">
        <Button size="sm" showArrow={false} disabled={saving || steps.length < 2} onClick={save}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : "Enregistrer"}
        </Button>
        <button type="button" onClick={onClose} className="font-body text-[13px] text-ink-muted hover:text-ink">
          Annuler
        </button>
      </div>
    </div>
  );
}

function IconButton({ label, icon: Icon, ...props }: { label: string; icon: typeof X } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={label} className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-faint hover:bg-ink/[0.06] hover:text-ink disabled:opacity-25" {...props}>
      <Icon className="size-4" />
    </button>
  );
}

// ───────────────────────── advice

function AdviceCard({ advice, onAdvice }: { advice: Advice | null; onAdvice: (advice: Advice) => void }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const fresh = !!advice && now - Date.parse(advice.at) < 24 * 60 * 60 * 1000;

  async function ask() {
    setLoading(true);
    setMessage(null);
    track("stats_advice");
    try {
      const data = await (await fetch("/api/audience/conseil", { method: "POST" })).json();
      if (data.advice) onAdvice(data.advice);
      else setMessage(data.message ?? "L'analyse n'a pas marché. Réessaie dans un moment.");
    } catch {
      setMessage("L'analyse n'a pas marché. Réessaie dans un moment.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card
      title="Quoi corriger en premier"
      note={advice ? `Analyse du ${new Date(advice.at).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}, sur 30 jours.` : "L'IA lit tes 30 derniers jours et te donne 3 corrections, avec le prompt à coller."}
      action={
        !fresh && (
          <Button size="sm" showArrow={false} disabled={loading} onClick={ask}>
            <span className="flex items-center gap-2">
              {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {loading ? "Analyse en cours" : advice ? "Refaire l'analyse" : "Analyser"}
            </span>
          </Button>
        )
      }
    >
      {message && <p className="mt-4 font-body text-[14px] text-ink-muted">{message}</p>}
      {advice && (
        <div className="mt-4">
          <p className="font-body text-[15px] leading-relaxed text-ink">{advice.constat}</p>
          <ol className="mt-4 flex flex-col gap-2.5">
            {advice.actions.map((action, i) => (
              <li key={i}>
                <details className="group rounded-[14px] border border-ink/10 p-4" open={i === 0}>
                  <summary className="cursor-pointer list-none">
                    <span className="flex items-start justify-between gap-3 font-body text-[15px] font-semibold text-ink">
                      {i + 1}. {action.titre}
                      <Plus aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-faint transition-transform group-open:rotate-45" />
                    </span>
                    <span className="mt-1 block font-body text-[13.5px] leading-relaxed text-ink-muted">{action.pourquoi}</span>
                  </summary>
                  <div className="mt-4">
                    <PromptBlock label="Prompt à coller" text={action.prompt} />
                  </div>
                </details>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Card>
  );
}

// ───────────────────────── details

const dayLabel = (d: string, long = false) =>
  new Date(`${d}T12:00:00`).toLocaleDateString("fr-FR", long ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "short" });

function Days({ days }: { days: Report["days"] }) {
  const [over, setOver] = useState<number | null>(null);
  if (days.length < 2) return null;
  const max = Math.max(1, ...days.map((d) => d.n));
  const shown = over === null ? null : days[over];
  return (
    <Card title="Visiteurs par jour">
      <p className="mt-1 h-5 font-body text-[13px] text-ink-muted" aria-live="polite">
        {shown ? `${dayLabel(shown.d, true)} : ${people(shown.n)}` : `Meilleur jour : ${people(max === 1 && days.every((d) => !d.n) ? 0 : max)}`}
      </p>
      <div className="mt-4 flex h-[140px] items-end border-b border-ink/15" onPointerLeave={() => setOver(null)}>
        {days.map((d, i) => (
          <button
            key={d.d}
            type="button"
            aria-label={`${dayLabel(d.d, true)} : ${people(d.n)}`}
            onPointerEnter={() => setOver(i)}
            onFocus={() => setOver(i)}
            onBlur={() => setOver(null)}
            onClick={() => setOver(i)}
            className="flex h-full min-w-0 flex-1 cursor-default items-end justify-center px-px outline-none"
          >
            <span
              className={cn("w-full max-w-[24px] rounded-t-[4px] transition-colors", over === null || over === i ? "bg-accent-light" : "bg-accent-light/40")}
              style={{ height: d.n ? `${Math.max(3, (d.n / max) * 100)}%` : 0 }}
            />
          </button>
        ))}
      </div>
      <div className="mt-2 flex justify-between font-body text-[12px] text-ink-faint">
        <span>{dayLabel(days[0].d)}</span>
        <span>{dayLabel(days[days.length - 1].d)}</span>
      </div>
    </Card>
  );
}

function Ranking({ title, note, rows, empty = "Rien sur la période." }: { title: string; note?: string; rows: { name: string; n: number; extra?: string }[]; empty?: string }) {
  const [all, setAll] = useState(false);
  const max = Math.max(1, ...rows.map((r) => r.n));
  const shown = all ? rows : rows.slice(0, 7);
  return (
    <Card title={title} note={note}>
      {rows.length === 0 && <p className="mt-4 font-body text-[14px] text-ink-faint">{empty}</p>}
      <ul className="mt-4 flex flex-col gap-3">
        {shown.map((row) => (
          <li key={row.name}>
            <div className="flex items-baseline justify-between gap-3 font-body text-[13.5px]">
              <span className="min-w-0 truncate text-ink" title={row.name}>
                {row.name}
              </span>
              <span className="shrink-0 tabular-nums text-ink">
                {count(row.n)} {row.extra && <span className="text-ink-faint">{row.extra}</span>}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-r-[4px] bg-ink/[0.06]">
              <div className="h-full rounded-r-[4px] bg-accent-light" style={{ width: `${(row.n / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
      {rows.length > 7 && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-4 font-body text-[13px] text-ink-muted underline underline-offset-2 hover:text-ink">
          {all ? "Voir moins" : `Voir les ${rows.length}`}
        </button>
      )}
    </Card>
  );
}

function Journeys({ journeys }: { journeys: Report["journeys"] }) {
  const [all, setAll] = useState(false);
  if (!journeys.length) return null;
  return (
    <Card title="Les derniers visiteurs" note="Leur parcours, du premier au dernier geste. Aucun nom : chaque visiteur est anonyme.">
      <ul className="mt-4 flex flex-col divide-y divide-ink/8">
        {(all ? journeys : journeys.slice(0, 6)).map((j) => (
          <li key={j.visitor} className="py-4 first:pt-0 last:pb-0">
            <p className="font-body text-[13px] text-ink-muted">
              {[
                new Date(j.last_at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
                sourceLabel(j.source),
                DEVICES[j.device],
                j.country && countryLabel(j.country),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <ol className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {j.n > j.steps.length && <li className="font-body text-[12.5px] text-ink-faint">…</li>}
              {j.steps.map((s, i) => (
                <li
                  key={i}
                  className={cn(
                    "max-w-full truncate rounded-[8px] px-2.5 py-1 font-body text-[12.5px]",
                    s.k === "p" ? "bg-ink/[0.07] text-ink" : s.k === "c" ? "border border-ink/15 text-ink-muted" : "bg-success/12 text-success"
                  )}
                >
                  {s.k === "p" ? (s.n === "/" ? "Accueil" : s.n) : s.k === "c" ? `Clic : ${s.n}` : s.n}
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ul>
      {journeys.length > 6 && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-4 font-body text-[13px] text-ink-muted underline underline-offset-2 hover:text-ink">
          {all ? "Voir moins" : `Voir les ${journeys.length}`}
        </button>
      )}
    </Card>
  );
}
