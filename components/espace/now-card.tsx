"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { scrollToSection } from "@/components/espace/kit";
import { CODE_TOOLS } from "@/lib/espace/content";
import { GUIDE_STEPS } from "@/lib/espace/guide";
import { track } from "@/lib/analytics/track";

type Now = { id: string; title: string; how: string[]; cta: string; go: string };

/** The one thing to do next, whatever the state of the project. */
function nowFor({ idea, tool, checklist, launched, online }: { idea: string; tool: string | null; checklist: Record<string, boolean>; launched: boolean; online: boolean }): Now {
  if (!idea) return { id: "idea", title: "Choisis ton idée", how: ["Écris ton idée en une phrase, même simple.", "Pas d'idée ? Prends-en une dans la bibliothèque."], cta: "Choisir mon idée", go: "idee" };
  if (launched && online) return { id: "clients", title: "Ton site est en ligne. Trouve tes premiers clients", how: ["Choisis une vidéo à refaire.", "Filme-la avec ton téléphone.", "Publie-la aujourd'hui."], cta: "Voir les vidéos à faire", go: "/espace/bibliotheque/videos" };
  if (launched) return { id: "site-link", title: "Donne-nous le lien de ton site", how: ["On ne voit pas encore ton site.", "Il est en ligne ? Colle son lien, on vérifie qu'il s'ouvre.", "Il n'existe pas encore ? Dis-le-nous juste en dessous, et on le construit ensemble."], cta: "Mettre mon lien", go: "lancement" };
  if (!tool) return { id: "tool", title: "Choisis l'outil qui va créer ton site", how: ["C'est une IA : tu lui parles, elle construit.", "Tu débutes ? Prends Lovable : rien à installer."], cta: "Choisir mon outil", go: "code" };
  const at = GUIDE_STEPS.findIndex((s) => !checklist[s.id]);
  if (at === -1) return { id: "launch", title: "Mets le lien de ton site", how: ["Toutes tes étapes sont cochées.", "Colle l'adresse de ton site : on vérifie qu'il s'ouvre."], cta: "Mettre mon lien", go: "lancement" };
  const step = GUIDE_STEPS[at];
  const name = CODE_TOOLS.find((t) => t.id === tool)?.name ?? "ton outil";
  return {
    id: step.id,
    title: step.title,
    how: step.id === "site" && tool === "lovable" ? ["Touche « Créer mon site dans Lovable » : ton texte y est déjà.", "Envoie, et regarde ton site apparaître.", "Touche « Publish » dans Lovable, puis colle ici l'adresse de ton site."] : step.id === "share" ? ["Copie le message.", "Envoie-le à 5 personnes qui ressemblent à tes clients.", "Reviens ici et coche l'étape."] : ["Copie le texte qu'on a écrit pour toi.", `Colle-le dans ${name} et envoie. L'IA travaille toute seule quelques minutes.`, "Regarde le résultat, puis reviens ici et coche l'étape."],
    cta: step.id === "site" && tool === "lovable" ? "Créer mon site" : "Faire cette étape",
    go: `etape-${step.id}`,
  };
}

export function NowCard(props: Parameters<typeof nowFor>[0]) {
  const now = nowFor(props);
  const at = GUIDE_STEPS.findIndex((s) => s.id === now.id);
  const inPage = !now.go.startsWith("/");
  const open = () => {
    track("now_clicked", { id: now.id });
    if (inPage) scrollToSection(now.go.startsWith("etape-") && !document.getElementById(now.go) ? "guide" : now.go);
  };
  return (
    <section aria-label="À faire maintenant" className="rounded-[26px] border border-accent/45 bg-accent/[0.1] p-5 sm:p-8">
      <p className="font-body text-[14px] font-semibold text-accent-light">
        À faire maintenant{at >= 0 && <span className="font-normal text-ink-muted"> · étape {at + 1} sur {GUIDE_STEPS.length}</span>}
      </p>
      <h2 className="mt-1.5 font-display text-[24px] font-semibold leading-tight text-ink sm:text-[32px]">{now.title}</h2>
      <ol className="mt-3 flex flex-col gap-2 sm:mt-4 sm:gap-3">
        {now.how.map((line, i) => (
          <li key={line} className="flex gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink/10 font-display text-[14px] font-semibold text-ink">{i + 1}</span>
            <span className="pt-0.5 font-body text-[15.5px] leading-snug sm:text-[16px] sm:leading-relaxed text-ink">{line}</span>
          </li>
        ))}
      </ol>
      <Button className="mt-4 w-full sm:mt-6 sm:w-auto" href={inPage ? undefined : now.go} onClick={open}>
        {now.cta}
      </Button>
      <p className="mt-3 flex items-center gap-1.5 font-body text-[13.5px] text-ink-muted">
        <Check className="size-4 shrink-0 text-success" strokeWidth={3} /> Fais seulement ça. Le reste peut attendre.
      </p>
    </section>
  );
}
