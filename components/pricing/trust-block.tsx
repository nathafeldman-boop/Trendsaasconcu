"use client";

import Link from "next/link";
import { KeyRound, Lock, MessageCircle, RotateCcw, ShieldCheck, Sparkles } from "lucide-react";
import { SUPPORT_EMAIL, whatsappLink } from "@/lib/legal";
import { cn } from "@/lib/utils";

// Reassurance before paying: what happens right after, who answers, and how
// to leave. Only facts that are true for every plan.

const AFTER = [
  { icon: KeyRound, text: "Accès immédiat à ton espace, dès le paiement validé." },
  { icon: Sparkles, text: "Ton idée révélée, ton prompt de build écrit pour ton outil." },
  { icon: MessageCircle, text: "Un tuto guidé pas à pas pour tout mettre en place." },
];

export function TrustBlock({ className }: { className?: string }) {
  const whatsapp = whatsappLink("Salut, j'ai une question avant de payer SaaSFounder :");
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="glass-panel rounded-[18px] p-4">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-accent">Juste après ton paiement</p>
        <ol className="mt-3 flex flex-col gap-2.5">
          {AFTER.map((step, i) => (
            <li key={step.text} className="flex items-start gap-3 font-body text-[14px] leading-snug text-ink">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent/15 font-mono text-[11px] text-accent">{i + 1}</span>
              {step.text}
            </li>
          ))}
        </ol>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Fact icon={ShieldCheck} title="Satisfait ou remboursé">
          48 h de méthode sans vente : remboursé en entier.{" "}
          <Link href="/remboursement" target="_blank" className="underline underline-offset-2 hover:text-ink">
            Conditions
          </Link>
        </Fact>
        <Fact icon={RotateCcw} title="Sans engagement">
          Tu résilies en un clic depuis ton espace, sans justification.
        </Fact>
        <Fact icon={Lock} title="Paiement sécurisé">
          Encaissé par Stripe : on ne voit jamais ta carte.
        </Fact>
        <Fact icon={MessageCircle} title="Une vraie équipe">
          {whatsapp ? (
            <>
              Une question ?{" "}
              <a href={whatsapp} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
                Écris-nous sur WhatsApp
              </a>
            </>
          ) : (
            <>
              Une question ?{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="underline underline-offset-2 hover:text-ink">
                {SUPPORT_EMAIL}
              </a>
            </>
          )}
        </Fact>
      </div>
    </div>
  );
}

function Fact({ icon: Icon, title, children }: { icon: typeof Lock; title: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-[14px] border border-ink/10 bg-ink/[0.02] px-3.5 py-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-success" />
      <div>
        <p className="font-body text-[13.5px] font-semibold text-ink">{title}</p>
        <p className="font-body text-[12.5px] leading-snug text-ink-muted">{children}</p>
      </div>
    </div>
  );
}
