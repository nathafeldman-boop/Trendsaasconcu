import { createClient } from "@/lib/supabase/server";
import { MessagesList } from "@/components/admin/messages-list";

export const dynamic = "force-dynamic";

// Messages sent from the "Contacte-nous" bubble (RLS: admins only).
export default async function AdminMessagesPage() {
  const supabase = await createClient();
  const { data } = supabase
    ? await supabase.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(300)
    : { data: [] };
  const rows = data ?? [];
  const open = rows.filter((r) => !r.handled_at).length;
  return (
    <div className="mx-auto max-w-[900px] px-5 pb-10 pt-6">
      <h1 className="font-display text-[28px] font-semibold text-ink">Messages</h1>
      <p className="mt-1 font-body text-[14px] text-ink-muted">
        Envoyés depuis le bouton « Contacte-nous » · {open} à traiter. Ils arrivent aussi dans ta boîte mail : « Répondre » écrit directement à la personne quand elle a laissé son email.
      </p>
      <MessagesList initial={rows} />
    </div>
  );
}
