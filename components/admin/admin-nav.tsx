"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertTriangle, CalendarDays, Clapperboard, Dices, Flame, ListChecks, MessageCircle, Filter, LayoutDashboard, ReceiptText, UserPlus, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

// The admin modules: a column on the left on a computer, a scrolling row at
// the top on a phone.
const ITEMS = [
  { href: "/admin", label: "Vue d'ensemble", icon: LayoutDashboard },
  { href: "/admin/todo", label: "To-do", icon: ListChecks },
  { href: "/admin/messages", label: "Messages", icon: MessageCircle },
  { href: "/admin/inscriptions", label: "Inscriptions", icon: UserPlus },
  { href: "/admin/entonnoir", label: "Entonnoir", icon: Filter },
  { href: "/admin/periodes", label: "Jours & périodes", icon: CalendarDays },
  { href: "/admin/bottleneck", label: "Bottleneck", icon: AlertTriangle },
  { href: "/admin/createurs", label: "Créateurs", icon: Users },
  { href: "/admin/formats", label: "Formats viraux", icon: Flame },
  { href: "/admin/remboursements", label: "Remboursements", icon: ReceiptText },
  { href: "/lancer", label: "Simulation (nouvelle)", icon: Clapperboard },
  { href: "/simulation", label: "Simulation (ancienne)", icon: Clapperboard },
  { href: "/roue", label: "Roue des business", icon: Dices },
  { href: "/roue-noel", label: "Roue de Noël", icon: Dices },
];

const MESSAGES = "/admin/messages";

/** New contact messages for this admin. Opening « Messages » brings it back to 0. */
function useUnreadMessages(path: string) {
  const [unread, setUnread] = useState(0);
  const onMessages = path.startsWith(MESSAGES);
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    let gone = false;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      const { data, error } = await supabase.rpc("admin_unread_messages", { p_seen: onMessages });
      if (!gone && !error) setUnread(Number(data) || 0);
    };
    void check();
    // On the page itself, only its opening counts: a message that arrives later isn't on screen yet.
    if (onMessages) return () => { gone = true; };
    const timer = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      gone = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [onMessages]);
  return onMessages ? 0 : unread;
}

export function AdminNav() {
  const path = usePathname();
  const unread = useUnreadMessages(path);
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <nav className="sticky top-0 z-30 -mx-5 overflow-x-auto bg-canvas/90 px-5 py-2 backdrop-blur [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:top-6 lg:mx-0 lg:h-fit lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-width:thin] lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
      <ul className="flex w-max gap-2 lg:w-full lg:flex-col lg:gap-1">
        {ITEMS.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              className={cn(
                "flex items-center gap-2.5 whitespace-nowrap rounded-full border px-4 py-2 font-body text-[14px] font-medium transition-colors lg:rounded-[12px] lg:border-transparent lg:px-3 lg:py-2.5",
                active(href) ? "border-ink bg-ink text-canvas lg:border-transparent" : "border-ink/15 text-ink-muted hover:text-ink lg:hover:bg-ink/[0.05]"
              )}
            >
              <Icon className="size-4 shrink-0" />
              {label}
              {href === MESSAGES && unread > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 font-body text-[12px] font-bold leading-none text-white lg:ml-auto">
                  {unread > 99 ? "99+" : unread}
                  <span className="sr-only"> nouveaux messages</span>
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
