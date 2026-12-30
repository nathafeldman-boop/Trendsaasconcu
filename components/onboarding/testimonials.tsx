"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// What SaaSFounder's beta testers reported, as they reported it (names and
// photos shared with their agreement).
export type Review = { name: string; photo?: string; colors?: [string, string]; quote: string };

export const REVIEWS: Review[] = [
  { name: "Eléa", colors: ["#f472b6", "#8b5cf6"], quote: "J'ai fait 4 900 € en 2 semaines avec SaaSFounder. C'est incroyable." },
  { name: "Hugo", colors: ["#33f4ef", "#2563eb"], quote: "J'ai fait 4 000 € en 2 jours avec SaaSFounder. 2 paiements en moins de 8 heures, trop cool." },
  { name: "Kevin", photo: "/temoignages/kevin.webp", quote: "Incroyable. J'ai fait 3 700 € le premier mois." },
  { name: "Marvin", photo: "/temoignages/marvin.webp", quote: "En 24 heures, j'avais déjà fait 100 €." },
  { name: "Alex", photo: "/temoignages/alex.webp", quote: "J'ai fait 800 € en une seule journée." },
  { name: "Danny", photo: "/temoignages/danny.webp", quote: "Mon premier paiement est tombé une heure après avoir utilisé l'appli." },
];

export function ReviewAvatar({ review, className }: { review: Review; className?: string }) {
  if (review.photo) return <Image src={review.photo} alt="" width={96} height={96} className={cn("shrink-0 rounded-full object-cover", className)} />;
  const [from, to] = review.colors ?? ["#a1a1aa", "#52525b"];
  return (
    <span
      aria-hidden
      className={cn("flex shrink-0 items-center justify-center rounded-full font-display text-[15px] font-semibold text-white", className)}
      style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
    >
      {review.name[0]}
    </span>
  );
}

export function Stars() {
  return (
    <span role="img" aria-label="5 étoiles sur 5" className="text-[14px] leading-none tracking-[0.12em] text-[#ffcc00]">
      ★★★★★
    </span>
  );
}

const DISCLAIMER = "Avis de nos testeurs bêta · résultats individuels.";

/** One review at a time, moving on by itself: under the calculation. */
export function ReviewCarousel({ className }: { className?: string }) {
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => setCurrent((n) => (n + 1) % REVIEWS.length), 3200);
    return () => window.clearTimeout(id);
  }, [current]);
  const go = (by: number) => setCurrent((n) => (n + by + REVIEWS.length) % REVIEWS.length);
  const arrow =
    "flex size-7 items-center justify-center rounded-full border border-white/[0.13] font-body text-[12px] text-ink-muted transition-colors hover:text-ink";
  return (
    <div className={className}>
      <div className="rounded-[14px] border border-white/[0.13] bg-gradient-to-b from-[#15161b] to-[#0f1013] px-[18px] py-4 text-left">
        <div className="grid">
          {REVIEWS.map((review, i) => (
            <figure
              key={review.name}
              aria-hidden={i !== current}
              className={cn("col-start-1 row-start-1 transition-[opacity,transform] duration-300", i === current ? "opacity-100" : "translate-y-1.5 opacity-0")}
            >
              <figcaption className="flex items-center gap-2.5">
                <ReviewAvatar review={review} className="size-[30px]" />
                <b className="font-body text-[14.5px] font-semibold text-ink">{review.name}</b>
                <Stars />
              </figcaption>
              <blockquote className="mt-2.5 font-body text-[14.5px] leading-[1.5] text-ink-muted">« {review.quote} »</blockquote>
            </figure>
          ))}
        </div>
        <div className="mt-3.5 flex items-center justify-between">
          <button type="button" aria-label="Avis précédent" className={arrow} onClick={() => go(-1)}>
            ←
          </button>
          <span className="flex gap-1.5" aria-hidden>
            {REVIEWS.map((r, i) => (
              <i key={r.name} className={cn("h-1 rounded-full transition-all", i === current ? "w-4 bg-accent" : "w-1 bg-white/25")} />
            ))}
          </span>
          <button type="button" aria-label="Avis suivant" className={arrow} onClick={() => go(1)}>
            →
          </button>
        </div>
      </div>
      <p className="mt-2 text-center font-body text-[11px] text-ink-faint">{DISCLAIMER}</p>
    </div>
  );
}

/** All of them, one card each: on the plans page. */
export function ReviewList() {
  return (
    <div>
      <ul className="flex flex-col gap-2.5">
        {REVIEWS.map((review) => (
          <li key={review.name} className="flex items-center gap-3 rounded-[12px] border border-white/[0.09] px-3.5 py-4">
            <ReviewAvatar review={review} className="size-9" />
            <figure>
              <blockquote className="font-body text-[15px] leading-[1.55] text-ink">« {review.quote} »</blockquote>
              <figcaption className="mt-1 flex items-center gap-2.5 font-body text-[13.5px] text-ink">
                {review.name} <Stars />
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 font-body text-[11.5px] text-ink-faint">{DISCLAIMER}</p>
    </div>
  );
}
