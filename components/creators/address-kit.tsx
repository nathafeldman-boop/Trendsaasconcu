"use client";

import { useState } from "react";
import { SITE_URL } from "@/lib/site";

const SLIDE = "Tape saasfounder.eu dans ton navigateur\n(.eu, pas .fr)\nQuestionnaire gratuit\nCollaboration commerciale";
const CAPTION =
  "Collaboration commerciale · Le site : saasfounder.eu (avec .eu). Questionnaire gratuit pour trouver ton idée de SaaS.";
const COMMENT = "Le site, c'est saasfounder.eu (.eu, pas .fr). Le questionnaire est gratuit. Collaboration commerciale.";

/** utm_source ends up as the visitor's source, so signups show per creator. */
function bioLink(prefix: "tt" | "ig", handle: string) {
  const clean = handle.trim().replace(/^@/, "").toLowerCase();
  return `${SITE_URL}/commencer?utm_source=${encodeURIComponent(`${prefix}-${clean}`)}`;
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

export function AddressKit({ tiktok, instagram }: { tiktok: string | null; instagram: string | null }) {
  return (
    <section className="mt-6 rounded-[20px] border-2 border-accent/50 bg-accent/[0.06] p-5">
      <h2 className="font-display text-[20px] font-semibold text-ink">Écris toujours saasfounder.eu</h2>
      <p className="mt-1 font-body text-[13.5px] leading-relaxed text-ink-muted">
        Jamais « SaaSFounder » tout seul : sur Google, les gens tombent sur une ancienne adresse qui ne marche plus. Ajoute aussi
        l&apos;adresse à tes posts déjà en ligne, en commentaire.
      </p>
      <ul className="mt-4 flex flex-col gap-2">
        <CopyRow label="Dernière image du carrousel" text={SLIDE} />
        <CopyRow label="Description" text={CAPTION} />
        <CopyRow label="Commentaire à poster, et à épingler si possible" text={COMMENT} />
        {tiktok && <CopyRow label="Ton lien en bio TikTok" text={bioLink("tt", tiktok)} hint="TikTok l'autorise à partir de 1 000 abonnés." />}
        {instagram && <CopyRow label="Ton lien en bio Instagram" text={bioLink("ig", instagram)} hint="Modifier le profil, puis Liens." />}
      </ul>
    </section>
  );
}
