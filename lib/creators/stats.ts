import type { CreatorAccount, CreatorPost } from "@/lib/creators/store";
import { formatEuros, parisDay, payoutLabel } from "@/lib/creators/program";

// Numbers for the admin: what each creator brought this week, and overall.
// Computed from the same posts and earnings as the creator's own page.

const DAY_MS = 86_400_000;

export type CreatorStats = {
  postsToday: number;
  posts7d: number;
  posts30d: number;
  /** Days with at least one counted post, out of the last 7. */
  activeDays7d: number;
  views7d: number;
  earned7dCents: number;
  avgViews: number;
  best: CreatorPost | null;
  lastPostAt: string | null;
  tiktokViews: number;
  instagramViews: number;
  carousels: number;
  lastPayoutAt: string | null;
  /** Earned on posts since the last payout (what this Sunday's payment is mostly about). */
  sinceLastPayoutCents: number;
};

export function creatorStats(c: CreatorAccount, now = new Date()): CreatorStats {
  const counted = c.posts.filter((p) => p.counted);
  const today = parisDay(now);
  const within = (p: CreatorPost, days: number) => now.getTime() - new Date(p.postedAt).getTime() < days * DAY_MS;
  const last7 = counted.filter((p) => within(p, 7));
  const lastPayoutAt = c.payouts[0]?.created_at ?? null;
  const sinceLast = lastPayoutAt ? counted.filter((p) => p.postedAt > lastPayoutAt) : counted;
  const views = (platform: "tiktok" | "instagram") => counted.filter((p) => p.counted === platform).reduce((s, p) => s + p.views, 0);
  return {
    postsToday: counted.filter((p) => parisDay(p.postedAt) === today).length,
    posts7d: last7.length,
    posts30d: counted.filter((p) => within(p, 30)).length,
    activeDays7d: new Set(last7.map((p) => parisDay(p.postedAt))).size,
    views7d: last7.reduce((s, p) => s + p.views, 0),
    earned7dCents: last7.reduce((s, p) => s + p.earnedCents, 0),
    avgViews: counted.length ? Math.round(counted.reduce((s, p) => s + p.views, 0) / counted.length) : 0,
    best: counted.reduce<CreatorPost | null>((top, p) => (!top || p.views > top.views ? p : top), null),
    lastPostAt: counted.map((p) => p.postedAt).sort().at(-1) ?? null,
    tiktokViews: views("tiktok"),
    instagramViews: views("instagram"),
    carousels: counted.filter((p) => p.carousel).length,
    lastPayoutAt,
    sinceLastPayoutCents: sinceLast.reduce((s, p) => s + p.earnedCents, 0),
  };
}

/** The WhatsApp message sent once a creator has been paid. */
export function paidMessage(c: { name: string; payout_method: string }, amountCents: number, pageUrl: string) {
  const first = c.name.trim().split(/\s+/)[0] || c.name;
  return [
    `Salut ${first} ! C'est bon, tu as été payé ✅`,
    `${formatEuros(amountCents)} envoyés par ${payoutLabel(c.payout_method)}. Selon ta banque, ça peut prendre 1 à 2 jours pour arriver.`,
    `Merci pour tes vidéos cette semaine 🙏 Continue comme ça, on paie tous les dimanches.`,
    `Ton récap : ${pageUrl}`,
  ].join("\n\n");
}

/** Embeddable player for a video, so the admin can watch it without leaving the page. */
export function embedUrl(v: { platform: "tiktok" | "instagram"; video_id: string }) {
  if (v.platform === "instagram") return `https://www.instagram.com/p/${v.video_id.replace(/^ig:/, "")}/embed/`;
  return /^\d+$/.test(v.video_id) ? `https://www.tiktok.com/player/v1/${v.video_id}?rel=0&music_info=1&description=1` : null;
}
