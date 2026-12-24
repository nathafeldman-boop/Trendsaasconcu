"use client";

import { useState } from "react";
import { SITE_URL } from "@/lib/site";

const SLIDE = "SaaSFounder\n.eu (pas .fr)\nQuestionnaire gratuit\nCollaboration commerciale";
const REPLY = "C'est SaaSFounder, en .eu (pas .fr). Tape « saasfounder eu » sur Google, le questionnaire est gratuit.";

/** utm_source ends up as the visitor's source, so signups show per creator. */
function bioLink(handle: string) {
  const clean = handle.trim().replace(/^@/, "").toLowerCase();
  return `${SITE_URL}/commencer?utm_source=${encodeURIComponent(`ig-${clean}`)}`;
}

function CopyRow({ label, hint, text }: { label: string; hint?: string; text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <li className="rounded-[14px] border border-ink/10 p-3.5">
      <div className="flex items-center justify-between gap-3">
        <p className="font-body text-[14px] font-semibold text-ink">{label}</p>
        <button
          type="button"
          aria-label={`Copier : ${label}`}
          onClick={() => {
            navigator.clipboard?.writeText(text).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            });
          }}
          className="h-10 shrink-0 rounded-full bg-accent px-4 font-body text-[13px] font-semibold text-canvas"
        >
          {copied ? "Copié !" : "Copier"}
        </button>
      </div>
      <p className="mt-2 whitespace-pre-line break-words font-body text-[13px] leading-relaxed text-ink-muted">{text}</p>
      {hint && <p className="mt-1.5 font-body text-[12px] text-ink-faint">{hint}</p>}
    </li>
  );
}

export function AddressKit({ instagram }: { instagram: string | null }) {
  return (
    <section className="mt-6 rounded-[20px] border-2 border-accent/50 bg-accent/[0.06] p-5">
      <h2 className="font-display text-[20px] font-semibold text-ink">Précise toujours « en .eu »</h2>
      <p className="mt-1 font-body text-[13.5px] leading-relaxed text-ink-muted">
        Si tu écris « SaaSFounder » tout seul, les gens tombent sur une ancienne adresse qui ne marche plus. Sur TikTok, pas de lien ni
        d&apos;adresse complète dans ta bio, ta description ou tes commentaires.
      </p>
      <ul className="mt-4 flex flex-col gap-2">
        <CopyRow label="Dernière image du carrousel" text={SLIDE} />
        <CopyRow label="Réponse quand on demande le nom du site" text={REPLY} hint="Épingle-la si l'appli te le propose. Ajoute-la aussi à tes posts déjà en ligne." />
        {instagram && <CopyRow label="Ton lien en bio Instagram" text={bioLink(instagram)} hint="Instagram seulement : Modifier le profil, puis Liens." />}
      </ul>
    </section>
  );
}
