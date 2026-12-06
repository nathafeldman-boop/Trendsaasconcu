import type { createAdminClient } from "@/lib/supabase/admin";
import { createStripeClient } from "@/lib/stripe/client";
import { fetchVideoStats, parseTikTokUrl } from "@/lib/creators/tiktok";

// The 48-hour guarantee (app/remboursement): a request is only accepted when
// its conditions are met. Checked on the server, from the purchase date and
// the videos' own publication dates where the platform shows them (TikTok).

type AdminClient = NonNullable<ReturnType<typeof createAdminClient>>;

export const WINDOW_MS = 48 * 3_600_000;
const DAY_MS = 24 * 3_600_000;
export const VIDEOS_PER_DAY = 3;

export type Purchase = {
  purchaseAt: string;
  plan: string | null;
  /** Subscription still running (not cancelled) or lifetime plan. */
  active: boolean;
};

/** The first payment and whether the plan is still active, or null when the account never paid. */
export async function purchaseOf(admin: AdminClient, userId: string): Promise<Purchase | null> {
  const { data: profile } = await admin
    .from("profiles")
    .select("plan, has_access, stripe_subscription_id")
    .eq("id", userId)
    .maybeSingle();
  if (!profile) return null;

  const { data: firstPayment } = await admin
    .from("events")
    .select("created_at")
    .eq("user_id", userId)
    .eq("name", "payment_completed")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  let purchaseAt: string | null = firstPayment?.created_at ?? null;
  let active = Boolean(profile.has_access);
  if (profile.stripe_subscription_id) {
    const stripe = createStripeClient();
    const sub = await stripe?.subscriptions.retrieve(profile.stripe_subscription_id).catch(() => null);
    if (sub) {
      purchaseAt ??= new Date(sub.start_date * 1000).toISOString();
      active = active && (sub.status === "active" || sub.status === "trialing") && !sub.cancel_at_period_end && !sub.canceled_at;
    }
  }
  if (!purchaseAt) return null;
  return { purchaseAt, plan: profile.plan ?? null, active };
}

export type CheckedVideo = {
  url: string;
  platform: "tiktok" | "instagram" | "youtube";
  /** The day it counts for (1 or 2), from its real date when known, else the slot it was given in. */
  day: 1 | 2;
  postedAt: string | null;
  /** False when the platform doesn't show the date: an admin looks before refunding. */
  verified: boolean;
  error: string | null;
};

const INSTAGRAM = /^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/(?:reels?|p)\/([\w-]+)/i;
const YOUTUBE = /^(?:https?:\/\/)?(?:(?:www\.|m\.)?youtube\.com\/(?:shorts\/|watch\?v=)|youtu\.be\/)([\w-]{6,})/i;

/** Checks one link: a real video on a public network, published inside the guarantee window. */
export async function checkVideo(raw: string, slotDay: 1 | 2, purchaseAt: string): Promise<CheckedVideo> {
  const text = raw.trim();
  const start = new Date(purchaseAt).getTime();
  const tiktok = parseTikTokUrl(text);
  if (tiktok) {
    try {
      const stats = await fetchVideoStats(tiktok);
      if (!stats.postedAt) return { url: stats.url, platform: "tiktok", day: slotDay, postedAt: null, verified: false, error: null };
      const t = new Date(stats.postedAt).getTime();
      if (t < start) return { url: stats.url, platform: "tiktok", day: slotDay, postedAt: stats.postedAt, verified: true, error: "publiée avant ton achat" };
      if (t > start + WINDOW_MS) return { url: stats.url, platform: "tiktok", day: slotDay, postedAt: stats.postedAt, verified: true, error: "publiée après les 48 h" };
      return { url: stats.url, platform: "tiktok", day: t < start + DAY_MS ? 1 : 2, postedAt: stats.postedAt, verified: true, error: null };
    } catch (err) {
      return { url: tiktok, platform: "tiktok", day: slotDay, postedAt: null, verified: false, error: err instanceof Error ? err.message : "vidéo introuvable" };
    }
  }
  const ig = text.match(INSTAGRAM);
  if (ig) return { url: `https://www.instagram.com/reel/${ig[1]}/`, platform: "instagram", day: slotDay, postedAt: null, verified: false, error: null };
  const yt = text.match(YOUTUBE);
  if (yt) return { url: `https://www.youtube.com/shorts/${yt[1]}`, platform: "youtube", day: slotDay, postedAt: null, verified: false, error: null };
  return { url: text, platform: "tiktok", day: slotDay, postedAt: null, verified: false, error: "lien TikTok, Instagram ou YouTube non reconnu" };
}

export type Eligibility = {
  ok: boolean;
  /** What's missing, in plain words, for the member. */
  problems: string[];
  videos: CheckedVideo[];
  day1: number;
  day2: number;
};

/** Every condition of the guarantee, from the purchase and the links given (day 1 links, then day 2 links). */
export async function evaluate(purchase: Purchase, links: { day1: string[]; day2: string[] }, now = new Date()): Promise<Eligibility> {
  const problems: string[] = [];
  const deadline = new Date(purchase.purchaseAt).getTime() + WINDOW_MS;
  if (now.getTime() > deadline) problems.push("Le délai de 48 h après ton achat est dépassé : la garantie ne s'applique plus.");
  if (!purchase.active) problems.push("Ta formule est résiliée : une résiliation vaut renoncement à la garantie.");

  const raw = [
    ...links.day1.map((l) => ({ l, d: 1 as const })),
    ...links.day2.map((l) => ({ l, d: 2 as const })),
  ].filter((x) => x.l.trim());
  const videos = await Promise.all(raw.map((x) => checkVideo(x.l, x.d, purchase.purchaseAt)));

  const seen = new Set<string>();
  const valid = videos.filter((v) => {
    if (v.error || seen.has(v.url)) return false;
    seen.add(v.url);
    return true;
  });
  if (seen.size < videos.filter((v) => !v.error).length) problems.push("Le même lien est donné plusieurs fois : chaque vidéo ne compte qu'une fois.");
  for (const v of videos.filter((x) => x.error)) problems.push(`${v.url} : ${v.error}.`);

  const day1 = valid.filter((v) => v.day === 1).length;
  const day2 = valid.filter((v) => v.day === 2).length;
  if (day1 < VIDEOS_PER_DAY) problems.push(`Jour 1 : ${day1} vidéo${day1 > 1 ? "s" : ""} valable${day1 > 1 ? "s" : ""} sur ${VIDEOS_PER_DAY}.`);
  if (day2 < VIDEOS_PER_DAY) problems.push(`Jour 2 : ${day2} vidéo${day2 > 1 ? "s" : ""} valable${day2 > 1 ? "s" : ""} sur ${VIDEOS_PER_DAY}.`);

  return { ok: problems.length === 0, problems, videos, day1, day2 };
}
