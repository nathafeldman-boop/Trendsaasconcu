import type { Metadata } from "next";
import { getAuth } from "@/lib/supabase/auth";
import { guideKey } from "@/lib/espace/guide";
import { StoredCompetitorsSchema } from "@/lib/library/types";
import { TabHeader } from "@/components/espace/kit";
import { LibraryTabs } from "@/components/library/library-tabs";
import { CompetitorsLibrary } from "@/components/library/competitors-library";

export const metadata: Metadata = { title: "Tes concurrents — SaaSFounder" };

export default async function CompetitorsPage() {
  const { supabase, user } = await getAuth();
  if (!supabase || !user) return null;
  const { data } = await supabase
    .from("builder_progress")
    .select("idea_text, competitors")
    .eq("user_id", user.id)
    .maybeSingle();
  const stored = StoredCompetitorsSchema.safeParse(data?.competitors);

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-6 px-4 pb-8 pt-2 sm:px-8 sm:py-8 lg:px-12 lg:py-12">
      <TabHeader
        eyebrow="Bibliothèque"
        title="Tes concurrents."
        sub="L'IA cherche sur le web qui vend déjà quelque chose de proche de ton idée, à quel prix, et comment tu peux faire mieux."
      />
      <LibraryTabs active="concurrents" />
      <CompetitorsLibrary idea={guideKey(String(data?.idea_text ?? ""))} initial={stored.success ? stored.data : null} />
    </div>
  );
}
