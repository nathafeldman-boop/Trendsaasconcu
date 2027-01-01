"use client";

import { useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/ui/brand-logo";
import { CopyButton, Steps } from "@/components/espace/kit";
import { AskCoach } from "@/components/espace/shortcuts";
import type { DnsResult } from "@/lib/site/types";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/track";

// The records come from each host's own documentation (checked 2027-01-01).
// Where a value is specific to the member's site, we say to copy it.

type RecordRow = { type: string; name: string; value: string; copy?: boolean };
const COPY = "celle affichée chez ton hébergeur";

const HOSTS: Record<string, { name: string; brand?: "vercel" | "netlify" | "replit"; add: string; records: RecordRow[]; note?: string }> = {
  vercel: {
    name: "Vercel", brand: "vercel",
    add: "Chez Vercel, ouvre ton projet, puis Settings, puis Domains. Ajoute ton domaine.",
    records: [{ type: "A", name: "@", value: "76.76.21.21", copy: true }, { type: "CNAME", name: "www", value: COPY }],
    note: "Si Vercel affiche une autre valeur pour la ligne A, prends la sienne.",
  },
  netlify: {
    name: "Netlify", brand: "netlify",
    add: "Chez Netlify, ouvre ton site, puis Domain management. Clique sur Add a domain.",
    records: [{ type: "A", name: "@", value: "75.2.60.5", copy: true }, { type: "CNAME", name: "www", value: "ton-site.netlify.app" }],
    note: "Pour la deuxième ligne, mets l'adresse Netlify de ton propre site.",
  },
  lovable: {
    name: "Lovable",
    add: "Chez Lovable, ouvre les réglages du projet, puis Domains. Ajoute ton domaine (il faut une formule payante Lovable).",
    records: [{ type: "A", name: "@", value: COPY }, { type: "TXT", name: "_lovable", value: "commence par lovable_verify=" }],
  },
  replit: {
    name: "Replit", brand: "replit",
    add: "Chez Replit, ouvre ton site publié, puis ses réglages, et choisis de relier un domaine.",
    records: [{ type: "A", name: "@", value: COPY }, { type: "TXT", name: "@", value: COPY }],
  },
};

const REGISTRARS: Record<string, { name: string; path: string }> = {
  hostinger: { name: "Hostinger", path: "Ouvre Domaines, choisis ton domaine, puis DNS / Serveurs de noms." },
  ovh: { name: "OVH", path: "Ouvre Web Cloud, Noms de domaine, ton domaine, puis l'onglet Zone DNS." },
  ionos: { name: "IONOS", path: "Ouvre Domaines & SSL, ton domaine, puis l'onglet DNS." },
  autre: { name: "Un autre", path: "Cherche la page « DNS » ou « Zone DNS » de ton domaine." },
};

export function DomainGuide({ known }: { known: string }) {
  const [open, setOpen] = useState(false);
  const [hostId, setHost] = useState("vercel");
  const [registrar, setRegistrar] = useState("hostinger");
  const h = HOSTS[hostId];
  const r = REGISTRARS[registrar];

  return (
    <section id="domaine" className="scroll-mt-16 rounded-[26px] border border-ink/10 bg-ink/[0.025] p-5 sm:p-8">
      <h2 className="font-display text-[22px] font-semibold text-ink">Ton nom de domaine</h2>
      <p className="mt-1 max-w-2xl font-body text-[14.5px] leading-relaxed text-ink-muted">
        Une adresse comme mon-saas.fr fait plus sérieux et se retient. Ce n&apos;est pas obligatoire pour vendre : ton adresse actuelle marche déjà.
      </p>
      <DnsCheck initial={known} />

      <button type="button" aria-expanded={open} onClick={() => { setOpen(!open); if (!open) track("domain_guide_opened"); }} className="mt-5 flex w-full items-center justify-between gap-4 border-t border-ink/10 pt-5 text-left font-display text-[17px] font-semibold text-ink">
        Brancher mon domaine, pas à pas
        <ChevronDown className={cn("size-5 shrink-0 text-ink-muted transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="mt-5 flex flex-col gap-7">
          <Block n={1} title="Achète ton domaine">
            <p>
              Chez <Out href="https://www.hostinger.com/fr/nom-de-domaine">Hostinger</Out>, <Out href="https://www.ovhcloud.com/fr/domains/">OVH</Out> ou <Out href="https://www.ionos.fr/domaine">IONOS</Out>. Prends un .fr ou un .com court, sans tiret. Regarde le prix de renouvellement, pas seulement celui de la première année, et refuse les options en plus.
            </p>
          </Block>
          <Block n={2} title="Où est ton site ?">
            <Choices options={Object.entries(HOSTS).map(([id, x]) => ({ id, name: x.name, brand: x.brand }))} value={hostId} onPick={setHost} />
            <p className="mt-3">{h.add} Garde cette page ouverte : elle affiche les valeurs à recopier.</p>
          </Block>
          <Block n={3} title="Où as-tu acheté ton domaine ?">
            <Choices options={Object.entries(REGISTRARS).map(([id, x]) => ({ id, name: x.name, brand: id === "hostinger" ? ("hostinger" as const) : undefined }))} value={registrar} onPick={setRegistrar} />
            <p className="mt-3">{r.path}</p>
          </Block>
          <Block n={4} title="Ajoute ces lignes">
            <div className="overflow-hidden rounded-[16px] border border-ink/12">
              {h.records.map((row) => (
                <div key={row.type + row.name} className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 border-b border-ink/8 px-4 py-3.5 last:border-0 sm:grid-cols-[80px_110px_1fr_auto]">
                  <span className="font-mono text-[14px] font-semibold text-accent-light">{row.type}</span>
                  <span className="text-[14px]">Nom : <b className="font-mono font-semibold text-ink">{row.name}</b></span>
                  <span className="col-span-2 break-words text-[14px] sm:col-span-1">Valeur : <b className={cn("font-semibold text-ink", row.copy && "font-mono")}>{row.value}</b></span>
                  {row.copy && <span className="col-span-2 sm:col-span-1"><CopyButton text={row.value} /></span>}
                </div>
              ))}
            </div>
            {h.note && <p className="mt-2.5 text-[13.5px]">{h.note}</p>}
            <div className="mt-4">
              <Steps steps={["Supprime l'ancienne ligne A (et AAAA s'il y en a une) qui porte le même nom @.", "Ne touche jamais aux lignes MX : ce sont tes e-mails.", "« @ » veut dire le domaine tout seul. Certains sites demandent de laisser la case vide à la place."]} />
            </div>
          </Block>
          <Block n={5} title="Attends, puis vérifie">
            <p>C&apos;est souvent prêt en moins d&apos;une heure, parfois 48 h. Utilise « Vérifier » plus haut, puis change le lien de ton site ici.</p>
            <p className="mt-2">Pense aussi à remplacer l&apos;ancienne adresse dans Supabase (URL de connexion) et dans Stripe (webhook), sinon la connexion et les paiements peuvent casser.</p>
          </Block>
          <AskCoach question={`J'essaie de brancher mon nom de domaine (acheté chez ${r.name}, site chez ${h.name}) et ça ne marche pas. Voici ce que je vois : `}>Je suis bloqué, demander au coach</AskCoach>
        </div>
      )}
    </section>
  );
}

function DnsCheck({ initial }: { initial: string }) {
  const [domain, setDomain] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DnsResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  async function check(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    setResult(null);
    try {
      const data = await (await fetch("/api/site/dns", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domain }) })).json();
      if (data.dns) setResult(data.dns);
      else setMessage(data.message ?? "Ça n'a pas marché, réessaie.");
      track("domain_checked", { live: data.dns?.live ?? null });
    } catch {
      setMessage("Erreur réseau, réessaie.");
    } finally {
      setBusy(false);
    }
  }
  const verdict = result && (result.live && !result.parked
    ? { good: true, text: `${result.domain} est branché : ton adresse s'ouvre.` }
    : result.parked
      ? { good: false, text: "Ton domaine affiche encore la page de celui qui te l'a vendu. Ajoute les lignes ci-dessous." }
      : result.apex.length
        ? { good: false, text: `Ton domaine pointe vers ${result.points ?? result.apex[0]}, mais rien ne s'ouvre encore. Vérifie que tu l'as ajouté chez ton hébergeur, puis attends un peu.` }
        : result.nameservers.length
          ? { good: false, text: "Ton domaine existe, mais il ne pointe nulle part : il manque la ligne A." }
          : { good: false, text: "On ne trouve pas ce domaine. Vérifie l'orthographe. S'il vient d'être acheté, attends une heure." });
  return (
    <form onSubmit={check} className="mt-5">
      <label htmlFor="dns-domain" className="font-body text-[14px] font-medium text-ink">Tu as déjà un domaine ? Vérifie s&apos;il est bien branché</label>
      <div className="mt-2 flex flex-col gap-2.5 sm:flex-row">
        <input id="dns-domain" value={domain} onChange={(e) => setDomain(e.target.value)} autoCapitalize="none" autoCorrect="off" placeholder="mon-saas.fr" className="h-12 min-w-0 shrink-0 rounded-full sm:flex-1 sm:shrink border border-ink/15 bg-canvas px-5 font-body text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-accent" />
        <Button size="sm" variant="secondary" showArrow={false} disabled={busy || !domain.trim()} className="h-12">{busy ? <Loader2 className="size-4 animate-spin" /> : "Vérifier"}</Button>
      </div>
      {message && <p className="mt-3 font-body text-[14px] text-red-400">{message}</p>}
      {verdict && result && (
        <div className="mt-4">
          <p className={cn("font-body text-[15px] font-medium leading-relaxed", verdict.good ? "text-success" : "text-amber-300")}>{verdict.text}</p>
          <p className="mt-1.5 break-all font-mono text-[12.5px] leading-relaxed text-ink-faint">@ : {result.apex.join(", ") || "rien"}<br />www : {result.www.join(", ") || "rien"}</p>
        </div>
      )}
    </form>
  );
}

function Block({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <span className="font-display text-[22px] font-semibold leading-none tabular-nums text-accent-light">{n}</span>
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-[17px] font-semibold leading-tight text-ink">{title}</h3>
        <div className="mt-2.5 font-body text-[14.5px] leading-relaxed text-ink-muted">{children}</div>
      </div>
    </div>
  );
}

function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className="text-accent-light underline-offset-4 hover:underline">{children}</a>;
}

function Choices({ options, value, onPick }: { options: { id: string; name: string; brand?: React.ComponentProps<typeof BrandLogo>["brand"] }[]; value: string; onPick: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onPick(o.id)} className={cn("flex h-12 items-center gap-2.5 rounded-[14px] border px-4 font-body text-[14.5px] font-medium", o.id === value ? "border-accent bg-accent/15 text-ink" : "border-ink/12 text-ink-muted hover:text-ink")}>
          {o.brand && <BrandLogo brand={o.brand} className="size-4" />} {o.name}
        </button>
      ))}
    </div>
  );
}
