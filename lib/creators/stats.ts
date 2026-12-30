import type { CreatorAccount, CreatorPost } from "@/lib/creators/store";
import { earnedCents, formatEuros, parisDay, payoutLabel } from "@/lib/creators/program";

// Numbers for the admin: what each creator brought this week, and overall.
// Computed from the same posts and earnings as the creator's own page.

const DAY_MS = 86_400_000;

export type CreatorStats = {
  postsToday: number;
  posts7d: number;
  posts30d: number;
  /** Days with at least one counted post, out of the last 7. */
  activeDays7d: number;
  /** Views gained in the last 7 days by all their videos, old ones included. */
  views7d: number;
  /** What those views earned them, bonuses crossed in those days included. */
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

/** The Paris day `ago` days before `now`. */
export function dayAgo(ago: number, now = new Date()) {
  const noon = new Date(`${parisDay(now)}T12:00:00Z`);
  noon.setUTCDate(noon.getUTCDate() - ago);
  return noon.toISOString().slice(0, 10);
}

/** Views a post gained from `from` on (Paris days, included). */
export function gainedSince(p: Pick<CreatorPost, "gained">, from: string) {
  return Object.entries(p.gained ?? {}).reduce((t, [day, n]) => (day >= from ? t + n : t), 0);
}

export function creatorStats(c: CreatorAccount, now = new Date()): CreatorStats {
  const counted = c.posts.filter((p) => p.counted);
  const today = parisDay(now);
  const within = (p: CreatorPost, days: number) => now.getTime() - new Date(p.postedAt).getTime() < days * DAY_MS;
  const weekStart = dayAgo(6, now);
  const last7 = counted.filter((p) => within(p, 7));
  const lastPayoutAt = c.payouts[0]?.created_at ?? null;
  const sinceLast = lastPayoutAt ? counted.filter((p) => p.postedAt > lastPayoutAt) : counted;
  const views = (platform: "tiktok" | "instagram") => counted.filter((p) => p.counted === platform).reduce((s, p) => s + p.views, 0);
  return {
    postsToday: counted.filter((p) => parisDay(p.postedAt) === today).length,
    posts7d: last7.length,
    posts30d: counted.filter((p) => within(p, 30)).length,
    activeDays7d: new Set(last7.map((p) => parisDay(p.postedAt))).size,
    views7d: counted.reduce((s, p) => s + gainedSince(p, weekStart), 0),
    earned7dCents: counted.reduce((s, p) => s + p.earnedCents - earnedCents(p.views - gainedSince(p, weekStart), p.rate), 0),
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

export type PostKind = "video" | "carousel";

/** A carousel for the RPM, whoever posted it and whatever rate it is paid at (old ones keep the video rate). */
export function postKind(p: Pick<CreatorPost, "carousel" | "tiktok">): PostKind {
  return p.carousel || /\/photo\//.test(p.tiktok?.url ?? "") ? "carousel" : "video";
}

/**
 * First full day with views recorded as they come in. Before it, only totals
 * exist: a video's views are all on the day it was posted.
 */
export const DAILY_VIEWS_SINCE = "2026-12-31";

export type DayRow = { day: string; views: Record<PostKind, number>; cents: Record<PostKind, number>; estimated: boolean };

/**
 * Views gained and money in, per Paris day, today first. The split of the
 * money is an estimate, nothing tells which video brought a sale: each sale is
 * shared between videos and carousels by the views gained that day and the 2
 * days before; with none, it goes to the videos.
 */
export function dailyRows(posts: CreatorPost[], sales: { at: number; cents: number }[], now = new Date()): DayRow[] {
  const rows = new Map<string, DayRow>();
  const row = (day: string) => {
    let r = rows.get(day);
    if (!r) rows.set(day, (r = { day, views: { video: 0, carousel: 0 }, cents: { video: 0, carousel: 0 }, estimated: day < DAILY_VIEWS_SINCE }));
    return r;
  };
  for (const p of posts) {
    if (!p.counted) continue;
    for (const [day, n] of Object.entries(p.gained ?? {})) row(day).views[postKind(p)] += n;
  }
  for (const sale of sales) {
    const at = new Date(sale.at);
    const near = [0, 1, 2].map((ago) => rows.get(dayAgo(ago, at))?.views);
    const total = (kind: PostKind) => near.reduce((t, v) => t + Math.max(0, v?.[kind] ?? 0), 0);
    const all = total("video") + total("carousel");
    const carousel = all ? Math.round((sale.cents * total("carousel")) / all) : 0;
    const r = row(parisDay(at));
    r.cents.carousel += carousel;
    r.cents.video += sale.cents - carousel;
  }
  // Every day from the first one, quiet days included.
  const first = [...rows.keys()].sort()[0];
  if (first) for (let ago = 0; dayAgo(ago, now) >= first; ago++) row(dayAgo(ago, now));
  return [...rows.values()].sort((a, b) => b.day.localeCompare(a.day));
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
