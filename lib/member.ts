"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type Member = { status: "checking" | "none" | "member"; plan: string | null; admin: boolean };

const NONE: Member = { status: "none", plan: null, admin: false };

export async function askMember(): Promise<Member> {
  try {
    const supabase = createClient();
    // Read locally: visitors without an account cost no request.
    const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
    if (!data.session) return NONE;
    const res = await fetch("/api/checkout/etat", { cache: "no-store" });
    const body = res.ok ? await res.json() : null;
    return { status: body?.member ? "member" : "none", plan: body?.plan ?? null, admin: Boolean(body?.admin) };
  } catch {
    return NONE;
  }
}

/** After signing in from the questionnaire: members and admins belong in their space, not in the questions. */
export async function belongsInSpace() {
  const slow = new Promise<Member>((resolve) => setTimeout(() => resolve(NONE), 4000));
  const member = await Promise.race([askMember(), slow]);
  return member.status === "member" || member.admin;
}

/**
 * Whether this visitor already has access. Asked again when they come back to
 * the page (the browser's back button after paying, another tab, their bank's
 * app), so someone who has paid is never shown the plans as if they hadn't.
 */
export function useMember(): Member {
  const [member, setMember] = useState<Member>({ status: "checking", plan: null, admin: false });
  useEffect(() => {
    let live = true;
    let last = 0;
    const check = () => {
      if (Date.now() - last < 3000) return;
      last = Date.now();
      void askMember().then((next) => live && setMember(next));
    };
    const onShow = (event: PageTransitionEvent) => event.persisted && check();
    const onVisible = () => document.visibilityState === "visible" && check();
    check();
    window.addEventListener("pageshow", onShow);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      live = false;
      window.removeEventListener("pageshow", onShow);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return member;
}
