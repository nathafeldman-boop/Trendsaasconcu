import type { Metadata } from "next";
import { getAuth } from "@/lib/supabase/auth";
import { LIBRARY } from "@/lib/library/saas";
import { TabHeader } from "@/components/espace/kit";
import { LibraryTabs } from "@/components/library/library-tabs";
import { SaasLibrary } from "@/components/library/saas-library";

export const metadata: Metadata = { title: "Bibliothèque — SaaSFounder" };

export default async function LibraryPage() {
  const { supabase, user } = await getAuth();
  if (!supabase || !user) return null;
  const { data } = await supabase.from("builder_progress").select("idea_text, launched_at").eq("user_id", user.id).maybeSingle();

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-6 px-4 pb-8 pt-2 sm:px-8 sm:py-8 lg:px-12 lg:py-12">
      <TabHeader
        eyebrow="Bibliothèque"
        title="Les meilleurs SaaS du marché."
        sub="Des SaaS qui gagnent vraiment de l'argent : ce qu'ils vendent, comment ils ont trouvé leurs clients, et la version que tu pourrais en faire."
      />
      <LibraryTabs active="saas" />
      <SaasLibrary items={LIBRARY} userId={user.id} hasIdea={!!data?.idea_text?.trim()} locked={!!data?.launched_at} />
    </div>
  );
}
