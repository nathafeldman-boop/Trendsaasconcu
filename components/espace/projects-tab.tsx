"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TabHeader } from "@/components/espace/kit";
import { PROJECT_OFFERS, type ProjectOfferId, type ProjectsState } from "@/lib/projects/offers";
import { cn } from "@/lib/utils";

/** The member's projects: the launched one, and the second SaaS they can add. */
export function ProjectsTab({ state, justPaid, canManage }: { state: ProjectsState; justPaid: boolean; canManage: boolean }) {
  const [offer, setOffer] = useState<ProjectOfferId>("quarter");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function pay() {
    setBusy(true);
    setMessage(null);
    try {
      const data = await (await fetch("/api/projets/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ offer, termsAccepted: true }) })).json();
      if (data.url) return window.location.assign(data.url);
      setMessage("La page de paiement ne s'est pas ouverte. Réessaie.");
    } catch {
      setMessage("Erreur réseau, réessaie.");
    }
    setBusy(false);
  }

  async function open(to: 1 | 2) {
    setBusy(true);
    setMessage(null);
    try {
      const data = await (await fetch("/api/projets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to }) })).json();
      // A full load: every page shows the other project.
      if (data.ok) return window.location.assign("/espace");
      setMessage("Ce projet ne s'est pas ouvert. Réessaie.");
    } catch {
      setMessage("Erreur réseau, réessaie.");
    }
    setBusy(false);
  }

  const other = state.current === 1 ? 2 : 1;
  const exists = state.paid || state.current === 2 || Boolean(state.names.other);
  const chosen = PROJECT_OFFERS.find((o) => o.id === offer)!;

  return (
    <div className="mx-auto flex max-w-[940px] flex-col gap-8 px-4 pb-8 pt-2 sm:px-8 sm:py-8 lg:px-12 lg:py-12">
      <TabHeader eyebrow="Mes projets" title={exists ? "Tes projets." : "Ton projet."} sub="Chaque projet a sa propre idée, ses étapes, son site, ses chiffres et son Stripe." />

      {justPaid && state.paid && <p className="rounded-[18px] border border-success/30 bg-success/10 p-4 font-body text-[15px] text-success">C&apos;est payé, merci. Ton deuxième projet est prêt.</p>}
      {justPaid && !state.paid && <p className="rounded-[18px] border border-amber-300/30 bg-amber-300/10 p-4 font-body text-[15px] text-amber-200">Ton paiement est en cours de validation. Recharge la page dans une minute.</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <Card n={state.current} name={state.names.current} current launched={state.launched} />
        {exists && (
          <Card n={other} name={state.names.other}>
            {other === 1 || state.paid ? (
              <Button size="sm" onClick={() => open(other)} disabled={busy}>{busy ? "Ouverture…" : state.names.other ? "Ouvrir ce projet" : "Commencer ce projet"}</Button>
            ) : (
              <p className="font-body text-[14px] text-ink-muted">En pause : tout est gardé. Reprends l&apos;option ci-dessous pour le rouvrir.</p>
            )}
          </Card>
        )}
      </div>
      {message && <p className="font-body text-[14px] text-red-400">{message}</p>}

      {state.paid ? (
        canManage && <p className="font-body text-[14px] text-ink-muted">Ton option se gère dans « Gérer mon abonnement ». Si tu l&apos;arrêtes, ton deuxième projet est mis en pause, jamais supprimé.</p>
      ) : !state.launched ? (
        <section className="border-t border-ink/10 pt-7">
          <h2 className="font-display text-[22px] font-semibold text-ink">Un deuxième SaaS ?</h2>
          <p className="mt-2 max-w-xl font-body text-[15px] leading-relaxed text-ink-muted">Lance d&apos;abord celui-ci. Tant que ton MVP n&apos;est pas lancé, tu peux changer d&apos;idée gratuitement. Ensuite, tu pourras ajouter un deuxième projet.</p>
          <Link href="/espace#idee" className="mt-4 inline-block font-body text-[14.5px] font-medium text-accent-light hover:underline">Voir mon idée</Link>
        </section>
      ) : (
        <section className="rounded-[28px] border border-accent/35 bg-accent/[0.08] p-5 sm:p-9">
          <span className="flex size-12 items-center justify-center rounded-full bg-accent text-white"><Plus className="size-6" strokeWidth={2.5} /></span>
          <h2 className="mt-5 text-balance font-display text-[28px] font-semibold leading-[1.12] text-ink sm:text-[34px]">Lance ton deuxième SaaS.</h2>
          <p className="mt-2 max-w-xl font-body text-[15px] leading-relaxed text-ink-muted">Un nouveau projet vide à côté du premier : nouvelle idée, nouveau guide, nouveaux prompts. Tu passes de l&apos;un à l&apos;autre en un clic, et rien ne se mélange.</p>
          <div role="radiogroup" aria-label="Formule du deuxième projet" className="mt-7 grid gap-2.5 sm:grid-cols-3">
            {PROJECT_OFFERS.map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={offer === o.id}
                onClick={() => setOffer(o.id)}
                className={cn("flex items-center justify-between gap-3 rounded-[20px] border-2 p-4 text-left transition-colors sm:flex-col sm:items-start sm:p-5", offer === o.id ? "border-accent bg-canvas" : "border-ink/10 bg-canvas/40 hover:border-ink/25")}
              >
                <span>
                  <span className="block font-body text-[14.5px] font-medium text-ink">{o.label}</span>
                  <span className="block font-body text-[13px] text-ink-muted">{o.note}</span>
                </span>
                <span className="whitespace-nowrap sm:mt-4"><b className="font-display text-[28px] font-semibold text-ink">{o.price}</b> <span className="font-body text-[13px] text-ink-muted">{o.period}</span></span>
              </button>
            ))}
          </div>
          <Button onClick={pay} disabled={busy} showArrow={false} className="mt-5 w-full">{busy ? <Loader2 className="size-5 animate-spin" /> : `Ajouter mon deuxième projet · ${chosen.price}`}</Button>
          <p className="mt-4 font-body text-[13px] leading-relaxed text-ink-muted">
            {chosen.recurring ? `${chosen.price} ${chosen.period}, renouvelé automatiquement, résiliable quand tu veux.` : "Un seul paiement, sans renouvellement."} L&apos;option s&apos;ajoute à ta formule SaaSFounder, qui doit rester active. En payant, tu acceptes les <Link href="/conditions" className="underline underline-offset-2 hover:text-ink">CGV</Link>, tu demandes l&apos;accès immédiat et tu renonces au délai de rétractation de 14 jours.
          </p>
        </section>
      )}
    </div>
  );
}

function Card({ n, name, current, launched, children }: { n: number; name: string | null; current?: boolean; launched?: boolean; children?: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col justify-between gap-5 rounded-[24px] border p-6", current ? "border-ink/20 bg-ink/[0.05]" : "border-ink/10")}>
      <div>
        <p className="font-body text-[13.5px] text-ink-muted">Projet {n}{launched ? " · MVP lancé" : ""}</p>
        <p className="mt-1 break-words font-display text-[24px] font-semibold leading-tight text-ink">{name ?? "Pas encore d'idée"}</p>
      </div>
      {current ? <p className="flex items-center gap-1.5 font-body text-[14px] font-medium text-success"><Check className="size-4" strokeWidth={3} /> Ouvert en ce moment</p> : <div>{children}</div>}
    </div>
  );
}
