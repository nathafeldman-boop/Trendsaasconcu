"use client";

import { useState } from "react";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/ui/brand-logo";
import { CopyButton, PromptBlock, Steps, TabHeader } from "@/components/espace/kit";
import { AskCoach } from "@/components/espace/shortcuts";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics/track";

type Access = { url: string; lastUsedAt: string | null };
type App = { id: string; name: string; brand?: "claude" | "cursor"; steps: string[]; link?: { label: string; href: string }; note?: string; config?: (url: string) => string };

// Steps read in each app's own help pages on 2027-01-01.
const APPS: App[] = [
  {
    id: "claude", name: "Claude", brand: "claude",
    steps: ["Ouvre Claude, puis les réglages, puis « Connecteurs ».", "Clique sur « Ajouter un connecteur personnalisé ».", "Nom : SaaSFounder. Colle ton lien dans la case de l'adresse, puis « Ajouter ».", "Dans une conversation, active SaaSFounder et écris : « Regarde mon projet SaaSFounder et dis-moi la prochaine étape. »"],
    link: { label: "Ouvrir les connecteurs de Claude", href: "https://claude.ai/settings/connectors" },
    note: "Marche aussi avec Claude gratuit, qui accepte un seul connecteur de ce type.",
  },
  {
    id: "code", name: "Claude Code", brand: "claude",
    steps: ["Ouvre ton terminal dans le dossier de ton SaaS.", "Colle la commande ci-dessous et valide.", "Relance Claude Code et demande-lui ta prochaine étape."],
    config: (url) => `claude mcp add --transport http saasfounder ${url}`,
  },
  {
    id: "chatgpt", name: "ChatGPT",
    steps: ["Sur ordinateur, ouvre les réglages de ChatGPT, puis « Applications et connecteurs ».", "Dans les paramètres avancés, active le « mode développeur ».", "Crée un connecteur : nom SaaSFounder, colle ton lien, et choisis « Aucune authentification ».", "Dans une conversation, ajoute SaaSFounder depuis le bouton +, puis pose ta question."],
    note: "Selon ta formule ChatGPT, cette option peut être absente ou limitée à la lecture. Dans ce cas, utilise Claude.",
  },
  {
    id: "lovable", name: "Lovable",
    steps: ["Ouvre la page « Connectors » de Lovable.", "Choisis « Add custom », puis « MCP server ».", "Nom : SaaSFounder. Colle ton lien dans « Server URL », puis « Add server ».", "Demande à Lovable de lire ton projet SaaSFounder avant de construire."],
  },
  {
    id: "cursor", name: "Cursor", brand: "cursor",
    steps: ["Dans le dossier de ton projet, ouvre ou crée le fichier .cursor/mcp.json.", "Colle le texte ci-dessous et enregistre.", "Ajoute .cursor/mcp.json à ton .gitignore : ton lien est personnel."],
    config: (url) => JSON.stringify({ mcpServers: { saasfounder: { url } } }, null, 2),
  },
  {
    id: "mistral", name: "Le Chat",
    steps: ["Ouvre Le Chat (Mistral), puis « Connectors ».", "Clique sur « Add Connector », onglet « Custom MCP Connector ».", "Nom : SaaSFounder. Colle ton lien et valide."],
  },
];

const ASKS = [
  "Regarde mon projet SaaSFounder et fais la prochaine étape avec moi.",
  "Lis mon site avec SaaSFounder et corrige ce qui ne va pas.",
  "Avec SaaSFounder, trouve-moi 3 vidéos à tourner aujourd'hui et écris les textes.",
  "J'ai fait 40 € et 3 000 vues hier. Note-le dans SaaSFounder et dis-moi quoi faire.",
];

/** The member's personal MCP address, and how to add it to each AI. */
export function ConnectorTab({ initial }: { initial: Access | null }) {
  const [access, setAccess] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [appId, setApp] = useState("claude");
  const app = APPS.find((a) => a.id === appId)!;

  async function create(replace = false) {
    setBusy(true);
    setMessage(null);
    try {
      const data = await (await fetch("/api/mcp-cle", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ replace }) })).json();
      if (data.access) setAccess(data.access);
      else setMessage(data.message ?? "Ça n'a pas marché, réessaie.");
      setConfirm(false);
    } catch {
      setMessage("Erreur réseau, réessaie.");
    } finally {
      setBusy(false);
    }
  }

  const hidden = access?.url.replace(/sfm_.*/, "sfm_••••••••••••••••");

  return (
    <div className="mx-auto flex max-w-[940px] flex-col gap-8 px-4 pb-8 pt-2 sm:px-8 sm:py-8 lg:px-12 lg:py-12">
      <TabHeader
        eyebrow="Mon IA"
        title="Relie ton IA à SaaSFounder."
        sub="Ton Claude ou ton ChatGPT voit ton idée, tes étapes, ton site et tes chiffres. Tu n'as plus rien à lui réexpliquer, et il coche tes étapes tout seul."
      />

      <section className="rounded-[26px] border border-accent/30 bg-accent/[0.07] p-5 sm:p-8">
        {access ? (
          <>
            <h2 className="font-display text-[20px] font-semibold text-ink">Ton lien personnel</h2>
            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <p className="min-w-0 flex-1 break-all rounded-[16px] border border-ink/12 bg-canvas px-4 py-3.5 font-mono text-[13px] leading-relaxed text-ink">{shown ? access.url : hidden}</p>
              <div className="flex gap-2">
                <CopyButton text={access.url} label="Lien MCP" className="h-11 px-5 text-[13px] text-ink" />
                <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? "Cacher le lien" : "Voir le lien"} className="flex size-11 items-center justify-center rounded-full border border-ink/15 text-ink-muted hover:text-ink">{shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
              </div>
            </div>
            <p className="mt-3 flex items-start gap-2 font-body text-[13.5px] leading-relaxed text-ink-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" /> Garde-le pour toi : il ouvre ton projet. Il ne donne jamais tes clés, et ne peut ni payer ni rembourser.
            </p>
            <p className="mt-2 font-body text-[13px] text-ink-faint">{access.lastUsedAt ? `Utilisé pour la dernière fois le ${new Date(access.lastUsedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}.` : "Pas encore utilisé."}</p>
            <div className="mt-3 flex flex-wrap items-center gap-4 font-body text-[13px]">
              {confirm ? (
                <>
                  <span className="text-ink-muted">L&apos;ancien lien ne marchera plus.</span>
                  <button type="button" disabled={busy} onClick={() => create(true)} className="font-medium text-ink underline underline-offset-4">Oui, changer</button>
                  <button type="button" onClick={() => setConfirm(false)} className="text-ink-faint hover:text-ink">Annuler</button>
                </>
              ) : (
                <button type="button" onClick={() => setConfirm(true)} className="text-ink-faint hover:text-ink">Je l&apos;ai partagé par erreur, changer de lien</button>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-[22px] font-semibold text-ink">Crée ton lien</h2>
              <p className="mt-1 max-w-md font-body text-[14.5px] leading-relaxed text-ink-muted">Un seul lien à coller dans ton IA. Deux minutes, rien à installer.</p>
            </div>
            <Button onClick={() => create()} disabled={busy} showArrow={false} className="shrink-0">{busy ? <Loader2 className="size-5 animate-spin" /> : "Créer mon lien"}</Button>
          </div>
        )}
        {message && <p className="mt-3 font-body text-[14px] text-red-400">{message}</p>}
      </section>

      <section>
        <h2 className="font-display text-[22px] font-semibold text-ink">Tu utilises quelle IA ?</h2>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {APPS.map((a) => (
            <button key={a.id} type="button" aria-pressed={a.id === appId} onClick={() => { setApp(a.id); track("mcp_app_picked", { app: a.id }); }} className={cn("flex h-14 items-center gap-2.5 rounded-[16px] border px-4 font-body text-[15px] font-medium", a.id === appId ? "border-accent bg-accent/15 text-ink" : "border-ink/12 text-ink-muted hover:text-ink")}>
              {a.brand && <BrandLogo brand={a.brand} className="size-5" />} {a.name}
            </button>
          ))}
        </div>
        <div className="mt-6">
          <Steps steps={app.steps} />
          {app.config && <div className="mt-5">{access ? <PromptBlock label={`À coller (${app.name})`} text={app.config(access.url)} /> : <p className="font-body text-[14px] text-ink-muted">Crée d&apos;abord ton lien ci-dessus : le texte à coller apparaîtra ici.</p>}</div>}
          {app.link && <a href={app.link.href} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block font-body text-[14.5px] font-medium text-accent-light hover:underline">{app.link.label}</a>}
          {app.note && <p className="mt-4 max-w-xl font-body text-[13.5px] leading-relaxed text-ink-faint">{app.note}</p>}
          <AskCoach question={`Je n'arrive pas à connecter SaaSFounder à ${app.name}. Voici ce que je vois : `} className="mt-4">Je n&apos;y arrive pas</AskCoach>
        </div>
      </section>

      <section>
        <h2 className="font-display text-[22px] font-semibold text-ink">Une fois relié, demande-lui</h2>
        <ul className="mt-4 flex flex-col divide-y divide-ink/8">
          {ASKS.map((a) => <li key={a} className="flex items-center justify-between gap-4 py-3.5"><span className="font-body text-[15px] leading-snug text-ink">{a}</span><CopyButton text={a} /></li>)}
        </ul>
      </section>
    </div>
  );
}
