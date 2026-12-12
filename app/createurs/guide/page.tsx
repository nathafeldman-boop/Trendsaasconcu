import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CreatorGuide } from "@/components/creators/creator-guide";

export const metadata: Metadata = {
  title: "Le guide créateur — SaaSFounder",
  robots: { index: false, follow: false },
};

export default function CreatorGuidePage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-20 pt-8 sm:px-8">
      <Link href="/createurs" className="inline-flex items-center gap-1.5 font-body text-[13px] text-ink-muted hover:text-ink">
        <ArrowLeft className="size-3.5" /> Programme créateurs
      </Link>
      <h1 className="mt-4 font-display text-3xl font-semibold text-ink">Le guide créateur</h1>
      <p className="mt-1 font-body text-ink-muted">Poster, être payé, parler de SaaSFounder : tout est ici.</p>
      <CreatorGuide standalone />
    </div>
  );
}
