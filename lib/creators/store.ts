import { createAdminClient } from "@/lib/supabase/admin";
import { CAROUSEL_RATE_CENTS_PER_1000_VIEWS, CONTEST, contestStatus, RATE_CENTS_PER_1000_VIEWS, earnedCents, normalizeHandle, parisDay, rateForDay, streak } from "@/lib/creators/program";
import { fetchVideoStats, parseTikTokUrl, resolve as resolveTikTok } from "@/lib/creators/tiktok";

export type Creator = {
  id: string;
  token: string;
  created_at: string;
  name: string;
  tiktok_handle: string;
  instagram_handle: string | null;
  phone: string;
  payout_method: string;
  payout_details: string;
  /** For the daily reminders to post; null for creators who signed up before it was asked. */
  email: string | null;
  reminders_off_at: string | null;
};

export type CreatorVideo = {
  id: string;
  creator_id: string;
  created_at: string;
  url: string;
  platform: "tiktok" | "instagram";
  video_id: string;
  author: string | null;
  posted_at: string | null;
  views: number;
  views_checked_at: string | null;
  /** "carousel" for a photo post (paid less), detected from the TikTok link or page. */
  format: "video" | "carousel";
  /** Instagram views typed by the creator themself, not yet checked by an admin. */
  views_declared_at: string | null;
  /** Set when an admin approved the video despite its warnings. */
  verified_at: string | null;
  last_error: string | null;
  status: "active" | "rejected";
  rejected_reason: string | null;
  /** The other platform's row for the same video (TikTok ↔ Instagram). */
  pair_id: string | null;
};

/**
 * One video, posted on TikTok, Instagram or both. Only the platform with
 * the most views is paid: the two counts are never added.
 */
export type CreatorPost = {
  key: string;
  tiktok: CreatorVideo | null;
  instagram: CreatorVideo | null;
  /** The views paid: the best of the active platforms. */
  views: number;
  counted: "tiktok" | "instagram" | null;
  /** Cents per 1 000 views: carousels are paid less, boosted days more. */
  rate: number;
  carousel: boolean;
  earnedCents: number;
  postedAt: string;
  /** Admin only: views gained per Paris day by the platform counted (creator_views_daily). */
  gained?: Record<string, number>;
};

export type CreatorPayout = { id: string; creator_id: string; created_at: string; amount_cents: number; note: string | null };

export type CreatorAccount = Creator & {
  videos: CreatorVideo[];
  posts: CreatorPost[];
  payouts: CreatorPayout[];
  views: number;
  streak: ReturnType<typeof streak>;
  earnedCents: number;
  paidCents: number;
  dueCents: number;
  /** The leaderboard (lib/creators/program.ts CONTEST). */
  contest: ContestEntry;
};

export type ContestEntry = {
  /** Earned by the videos published during the contest. */
  earnedCents: number;
  /** 1-based, null when nothing earned yet. */
  rank: number | null;
  /** % of the contest earnings for this rank (0 outside the podium). */
  prizePct: number;
  /** The prize: projected while running, added to the earnings once ended. */
  prizeCents: number;
};

/** Views are re-read at most this often, however often the refresh is called. */
const REFRESH_EVERY_MS = 9 * 60 * 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function db() {
  const client = createAdminClient();
  if (!client) throw new Error("Supabase service role not configured");
  return client;
}

/** Posts added from this moment on are paid at the carousel rate when they are carousels. */
const CAROUSEL_RATE_SINCE = "2026-12-02T18:30:00Z";

/** Groups a creator's videos into posts: a TikTok and its Instagram twin are one post. */
export function groupPosts(videos: CreatorVideo[]): CreatorPost[] {
  const groups = new Map<string, CreatorVideo[]>();
  for (const v of videos) {
    const key = v.pair_id ?? v.id;
    groups.set(key, [...(groups.get(key) ?? []), v]);
  }
  const posts = [...groups.entries()].map(([key, rows]) => {
    const tiktok = rows.find((r) => r.platform === "tiktok") ?? null;
    const instagram = rows.find((r) => r.platform === "instagram") ?? null;
    const active = rows.filter((r) => r.status === "active");
    const best = active.reduce<CreatorVideo | null>((top, r) => (!top || Number(r.views) > Number(top.views) ? r : top), null);
    const views = best ? Number(best.views) : 0;
    const postedAt = rows.map((r) => r.posted_at ?? r.created_at).sort()[0];
    const carousel = (best ?? rows[0])?.format === "carousel";
    const rate = carousel ? CAROUSEL_RATE_CENTS_PER_1000_VIEWS : RATE_CENTS_PER_1000_VIEWS;
    return { key, tiktok, instagram, views, counted: best?.platform ?? null, rate, carousel, earnedCents: best ? earnedCents(views, rate) : 0, postedAt };
  });
  // Boosted days: the day's first video keeps the usual rate, the 2nd, 3rd…
  // get the boosted one.
  const seenPerDay = new Map<string, number>();
  for (const post of [...posts].sort((a, b) => a.postedAt.localeCompare(b.postedAt))) {
    if (!post.counted || post.carousel) continue;
    const day = parisDay(post.postedAt);
    const rank = (seenPerDay.get(day) ?? 0) + 1;
    seenPerDay.set(day, rank);
    if (rank >= 2 && rateForDay(day) !== RATE_CENTS_PER_1000_VIEWS) {
      post.rate = rateForDay(day);
      post.earnedCents = earnedCents(post.views, post.rate);
    }
  }
  return posts.sort((a, b) => b.postedAt.localeCompare(a.postedAt));
}

function account(creator: Creator, videos: CreatorVideo[], payouts: CreatorPayout[]): CreatorAccount {
  const posts = groupPosts(videos);
  const counted = posts.filter((p) => p.counted);
  const views = counted.reduce((sum, p) => sum + p.views, 0);
  // The day each counted post went up (until it is read, the day it was added).
  const run = streak(counted.map((p) => parisDay(p.postedAt)));
  const earned = counted.reduce((sum, p) => sum + p.earnedCents, 0) + run.bonusCents;
  const paid = payouts.reduce((sum, p) => sum + p.amount_cents, 0);
  const contest: ContestEntry = { earnedCents: contestEarnings(posts), rank: null, prizePct: 0, prizeCents: 0 };
  return { ...creator, videos, posts, payouts, views, streak: run, earnedCents: earned, paidCents: paid, dueCents: Math.max(0, earned - paid), contest };
}

function contestEarnings(posts: CreatorPost[]) {
  const start = new Date(CONTEST.start).getTime();
  const end = new Date(CONTEST.end).getTime();
  return posts
    .filter((p) => {
      const t = new Date(p.postedAt).getTime();
      return p.counted && t >= start && t < end;
    })
    .reduce((sum, p) => sum + p.earnedCents, 0);
}

/**
 * Ranks every creator on the leaderboard. While it runs, the prize is a
 * projection. Once it has ended, the podium is written down once (so it
 * doesn't move as late views come in) and the prize joins the earnings.
 */
export async function applyContest(accounts: CreatorAccount[]) {
  const status = contestStatus();
  if (status === "before") return accounts;
  let ranks = new Map<string, number>();
  if (status === "ended") {
    const supabase = db();
    const { data } = await supabase.from("contest_results").select("creator_id, rank").eq("contest", CONTEST.id);
    if (data && data.length) ranks = new Map(data.map((r) => [r.creator_id as string, r.rank as number]));
    else {
      ranks = liveRanks(accounts);
      const rows = [...ranks].map(([creator_id, rank]) => ({ contest: CONTEST.id, creator_id, rank, prize_pct: CONTEST.prizes[rank - 1] ?? 0 }));
      if (rows.length) await supabase.from("contest_results").upsert(rows, { onConflict: "contest,creator_id", ignoreDuplicates: true });
    }
  } else ranks = liveRanks(accounts);

  for (const a of accounts) {
    const rank = ranks.get(a.id) ?? null;
    const prizePct = rank ? (CONTEST.prizes[rank - 1] ?? 0) : 0;
    const prizeCents = Math.round((a.contest.earnedCents * prizePct) / 100);
    a.contest = { ...a.contest, rank, prizePct, prizeCents };
    if (status === "ended" && prizeCents > 0) {
      a.earnedCents += prizeCents;
      a.dueCents = Math.max(0, a.earnedCents - a.paidCents);
    }
  }
  return accounts;
}

function liveRanks(accounts: CreatorAccount[]) {
  const ranked = accounts
    .filter((a) => a.contest.earnedCents > 0)
    .sort((a, b) => b.contest.earnedCents - a.contest.earnedCents || a.created_at.localeCompare(b.created_at));
  return new Map(ranked.map((a, i) => [a.id, i + 1]));
}

export type BoardRow = {
  id: string;
  name: string;
  handle: string;
  earnedCents: number;
  /** Views of the videos published during the contest. */
  views: number;
  /** Views since they joined. */
  totalViews: number;
  rank: number;
  prizePct: number;
  prizeCents: number;
};

function contestViews(posts: CreatorPost[]) {
  const start = new Date(CONTEST.start).getTime();
  const end = new Date(CONTEST.end).getTime();
  return posts.filter((p) => p.counted && new Date(p.postedAt).getTime() >= start && new Date(p.postedAt).getTime() < end).reduce((sum, p) => sum + p.views, 0);
}

/**
 * The public leaderboard: every creator who has posted at least one video,
 * first to last. Those who earned during the contest come first, by contest
 * rank; then the others, by contest views and total views (no prize for them).
 * Names are first name and initial.
 */
export function contestBoard(accounts: CreatorAccount[]): BoardRow[] {
  const posted = accounts.filter((a) => a.posts.some((p) => p.counted));
  const ranked = posted.filter((a) => a.contest.rank).sort((a, b) => (a.contest.rank ?? 0) - (b.contest.rank ?? 0));
  const others = posted
    .filter((a) => !a.contest.rank)
    .sort((a, b) => contestViews(b.posts) - contestViews(a.posts) || b.views - a.views || a.created_at.localeCompare(b.created_at));
  return [...ranked, ...others].map((a, i) => {
    const [first, ...rest] = a.name.trim().split(/\s+/);
    const initial = rest.length ? ` ${rest[rest.length - 1][0]?.toUpperCase()}.` : "";
    return {
      id: a.id,
      name: `${first}${initial}`,
      handle: a.tiktok_handle,
      earnedCents: a.contest.earnedCents,
      views: contestViews(a.posts),
      totalViews: a.views,
      rank: i + 1,
      prizePct: a.contest.prizePct,
      prizeCents: a.contest.prizeCents,
    };
  });
}

export type FeedVideo = { key: string; name: string; handle: string; url: string; platform: "tiktok" | "instagram"; views: number; postedAt: string };

/**
 * The other creators' videos, for inspiration: newest first, plus the most
 * viewed. Counted (not refused) posts only; first name and initial.
 */
export function creatorsFeed(accounts: CreatorAccount[], meId: string) {
  const all: FeedVideo[] = accounts
    .filter((a) => a.id !== meId)
    .flatMap((a) => {
      const [first, ...rest] = a.name.trim().split(/\s+/);
      const name = `${first}${rest.length ? ` ${rest[rest.length - 1][0]?.toUpperCase()}.` : ""}`;
      return a.posts
        .filter((p) => p.counted)
        .map((p) => {
          const v = (p.counted === "instagram" ? p.instagram : p.tiktok) ?? p.tiktok ?? p.instagram!;
          return { key: p.key, name, handle: a.tiktok_handle, url: v.url, platform: v.platform, views: p.views, postedAt: p.postedAt };
        });
    });
  return {
    latest: [...all].sort((a, b) => b.postedAt.localeCompare(a.postedAt)).slice(0, 24),
    top: [...all].sort((a, b) => b.views - a.views).slice(0, 10),
  };
}

/** One creator's account (the leaderboard ranks everyone, so all are loaded). */
export async function getCreatorAccount(token: string): Promise<CreatorAccount | null> {
  return (await getCreatorWithBoard(token))?.creator ?? null;
}

/** A creator's account and the public leaderboard. */
export async function getCreatorWithBoard(token: string) {
  if (!UUID.test(token)) return null;
  const all = await listCreatorAccounts();
  const creator = all.find((c) => c.token === token);
  if (!creator) return null;
  const sorted = (rows: CreatorVideo[]) => [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at));
  return { creator: { ...creator, videos: sorted(creator.videos) }, board: contestBoard(all), feed: creatorsFeed(all, creator.id) };
}

/** For the admin: every account, each post with the views it gained day by day. */
export async function listCreatorAccountsDaily(): Promise<CreatorAccount[]> {
  const [accounts, daily] = await Promise.all([listCreatorAccounts(), db().rpc("creator_views_by_day")]);
  if (daily.error) throw new Error(daily.error.message);
  const byVideo = daily.data as Record<string, Record<string, number>>;
  return accounts.map((a) => ({
    ...a,
    posts: a.posts.map((p) => ({ ...p, gained: byVideo[(p.counted && p[p.counted]?.id) || ""] ?? {} })),
  }));
}

export async function listCreatorAccounts(): Promise<CreatorAccount[]> {
  const supabase = db();
  const [creators, videos, payouts] = await Promise.all([
    supabase.from("creators").select("*").order("created_at", { ascending: false }),
    supabase.from("creator_videos").select("*").order("views", { ascending: false }),
    supabase.from("creator_payouts").select("*").order("created_at", { ascending: false }),
  ]);
  if (creators.error) throw new Error(creators.error.message);
  const byCreator = <T extends { creator_id: string }>(rows: T[] | null, id: string) => (rows ?? []).filter((r) => r.creator_id === id);
  return applyContest(
    ((creators.data ?? []) as Creator[]).map((c) =>
      account(c, byCreator(videos.data as CreatorVideo[] | null, c.id), byCreator(payouts.data as CreatorPayout[] | null, c.id))
    )
  );
}

/** A creator's personal link, from their TikTok handle and phone number (both as given at signup). */
export async function findCreatorToken(handle: string, phone: string) {
  const { data } = await db().from("creators").select("token, phone").ilike("tiktok_handle", handle).limit(1);
  const creator = data?.[0];
  return creator && creator.phone === phone ? (creator.token as string) : null;
}

export async function createCreator(input: Omit<Creator, "id" | "token" | "created_at" | "reminders_off_at">) {
  const { data, error } = await db().from("creators").insert(input).select("token").single();
  if (error) return { error: error.code === "23505" ? ("taken" as const) : ("failed" as const) };
  return { token: data.token as string };
}

type AddResult = { ok: true; video: CreatorVideo } | { ok: false; error: string };

const INSTAGRAM_URL = /^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/(?:(?!share\/)[\w.]+\/)?(reels?|p|tv)\/([\w-]+)/i;

/** The "Partager" links (instagram.com/share/reel/…) hide the reel's code: read it from the page. */
async function resolveInstagramShare(rawUrl: string): Promise<RegExpMatchArray | null> {
  const url = rawUrl.trim().replace(/^(?!https?:\/\/)/, "https://");
  if (!/^https:\/\/(?:www\.|m\.)?instagram\.com\/share\//i.test(url)) return null;
  try {
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(8000), headers: { "user-agent": "Mozilla/5.0" } });
    const canonical = [res.url, (await res.text()).match(/property="og:url" content="([^"]+)"/)?.[1] ?? ""];
    for (const candidate of canonical) {
      const match = candidate.match(INSTAGRAM_URL);
      if (match) return match;
    }
  } catch {
    // Unreachable: the creator is asked for the reel's own link.
  }
  return null;
}

/**
 * Adds an Instagram reel or post. Instagram doesn't let a site read view
 * counts without the account owner's authorisation, so its views are
 * entered by an admin from a screenshot the creator sends.
 */
async function addInstagramVideo(creator: CreatorAccount, pasted: string, pairId: string | null, views = 0): Promise<AddResult> {
  // Share buttons often paste a sentence around the link: keep only the link.
  const rawUrl = pasted.match(/(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/[^\s"'<>]+/i)?.[0] ?? pasted.trim();
  const match = rawUrl.match(INSTAGRAM_URL) ?? (await resolveInstagramShare(rawUrl));
  if (!match) return { ok: false, error: "Ce lien Instagram n'est pas reconnu : ouvre ton reel, touche « … » puis « Copier le lien », et colle-le ici." };
  const code = match[2];
  const { data, error } = await db()
    .from("creator_videos")
    .insert({
      creator_id: creator.id,
      platform: "instagram",
      url: `https://www.instagram.com/reel/${code}/`,
      video_id: `ig:${code}`,
      author: creator.instagram_handle ? normalizeHandle(creator.instagram_handle) : null,
      views,
      ...(views > 0 ? { views_checked_at: new Date().toISOString(), views_declared_at: new Date().toISOString() } : {}),
      last_error: null,
      pair_id: pairId,
    })
    .select("*")
    .single();
  if (error) return { ok: false, error: error.code === "23505" ? "Ce reel Instagram est déjà enregistré." : "Enregistrement impossible, réessaie." };
  return { ok: true, video: data as CreatorVideo };
}

/**
 * Adds a TikTok video, from any account: creators may post on a second
 * account. The admin sees a warning when it isn't theirs or when its views
 * look suspicious (videoWarnings).
 */
async function addTikTokVideo(creator: CreatorAccount, rawUrl: string, pairId: string | null): Promise<AddResult> {
  const url = parseTikTokUrl(rawUrl);
  if (!url) return { ok: false, error: "Colle le lien d'une vidéo TikTok (tiktok.com/@…/video/…)." };

  let stats: Awaited<ReturnType<typeof fetchVideoStats>> | null = null;
  let fetchError: string | null = null;
  try {
    stats = await fetchVideoStats(url);
  } catch (error) {
    fetchError = error instanceof Error ? error.message : "TikTok illisible";
  }

  // Views unreadable for now (just posted, carousel, TikTok slow): still add
  // it from its address, the refresh reads the views later.
  let fullUrl = stats?.url ?? url;
  if (!stats && !/\/(?:video|photo)\/\d+/.test(fullUrl)) {
    const resolved = await resolveTikTok(url).catch(() => null);
    if (resolved) fullUrl = resolved.url;
  }
  const fromUrl = fullUrl.match(/tiktok\.com\/@([\w.]+)\//)?.[1]?.toLowerCase();
  const author = stats?.author || fromUrl || null;
  const videoId = stats?.videoId ?? fullUrl.match(/\/(?:video|photo)\/(\d+)/)?.[1];
  if (!videoId) return { ok: false, error: "Lien TikTok introuvable : ouvre ta vidéo dans TikTok, touche « Partager » puis « Copier le lien », et colle-le ici." };

  const { data, error } = await db()
    .from("creator_videos")
    .insert({
      creator_id: creator.id,
      url: fullUrl,
      video_id: videoId,
      author,
      posted_at: stats?.postedAt ?? null,
      format: stats?.carousel || /\/photo\//.test(fullUrl) ? "carousel" : "video",
      views: stats?.views ?? 0,
      views_checked_at: stats ? new Date().toISOString() : null,
      last_error: fetchError,
      pair_id: pairId,
    })
    .select("*")
    .single();
  if (error) return { ok: false, error: error.code === "23505" ? "Cette vidéo TikTok est déjà enregistrée." : "Enregistrement impossible, réessaie." };
  return { ok: true, video: data as CreatorVideo };
}

/** Adds one video from a single link, TikTok or Instagram. */
export async function addCreatorVideo(token: string, rawUrl: string): Promise<AddResult> {
  const creator = await getCreatorAccount(token);
  if (!creator) return { ok: false, error: "Lien créateur invalide." };
  return /instagram\.com/i.test(rawUrl) ? addInstagramVideo(creator, rawUrl, null) : addTikTokVideo(creator, rawUrl, null);
}

type PostResult = { ok: true } | { ok: false; error: string };

/**
 * Adds one video posted on TikTok and/or Instagram (at least one link).
 * With `toPost`, adds the missing platform to a post already there.
 */
export async function addCreatorPost(
  token: string,
  links: { tiktok?: string; instagram?: string },
  toPost?: string,
  instagramViews = 0
): Promise<PostResult> {
  const creator = await getCreatorAccount(token);
  if (!creator) return { ok: false, error: "Lien créateur invalide." };
  const tiktok = links.tiktok?.trim() ?? "";
  const instagram = links.instagram?.trim() ?? "";
  if (!tiktok && !instagram) return { ok: false, error: "Colle au moins un lien : TikTok ou Instagram." };
  if (tiktok && /instagram\.com/i.test(tiktok)) return { ok: false, error: "Le premier champ attend un lien TikTok." };
  if (instagram && !/instagram\.com/i.test(instagram)) return { ok: false, error: "Le second champ attend un lien Instagram." };

  let pairId: string | null = null;
  if (toPost) {
    const post = creator.posts.find((p) => p.key === toPost);
    if (!post) return { ok: false, error: "Vidéo introuvable." };
    if ((tiktok && post.tiktok) || (instagram && post.instagram)) return { ok: false, error: "Cette vidéo a déjà ce lien." };
    pairId = post.key;
  }

  if (tiktok) {
    const added = await addTikTokVideo(creator, tiktok, pairId);
    if (!added.ok) return added;
    pairId ??= added.video.id;
  }
  if (instagram) {
    const added = await addInstagramVideo(creator, instagram, pairId, instagramViews);
    if (!added.ok) return { ok: false, error: tiktok ? `TikTok ajouté, mais pas l'Instagram : ${added.error}` : added.error };
  }
  return { ok: true };
}

/** Re-reads the views of the videos not checked in the last 9 minutes. */
export async function refreshStaleVideos({ limit = 40, concurrency = 5 } = {}) {
  const supabase = db();
  const before = new Date(Date.now() - REFRESH_EVERY_MS).toISOString();
  const { data } = await supabase
    .from("creator_videos")
    .select("id, url, views, author, creator_id, created_at")
    .eq("status", "active")
    .eq("platform", "tiktok")
    .or(`views_checked_at.is.null,views_checked_at.lt.${before}`)
    .order("views_checked_at", { ascending: true, nullsFirst: true })
    .limit(limit);
  const queue = [...(data ?? [])];
  let updated = 0;
  let failed = 0;

  async function worker() {
    for (let video = queue.shift(); video; video = queue.shift()) {
      const now = new Date().toISOString();
      try {
        const stats = await fetchVideoStats(video.url);
        await supabase
          .from("creator_videos")
          .update({
            // TikTok's counts can wobble down a little: never take views back.
            views: Math.max(Number(video.views), stats.views),
            author: stats.author || video.author,
            posted_at: stats.postedAt,
            // Carousels added before the carousel rate existed keep the video rate.
            ...(stats.carousel && video.created_at >= CAROUSEL_RATE_SINCE ? { format: "carousel" } : {}),
            views_checked_at: now,
            last_error: null,
          })
          .eq("id", video.id);
        updated++;
      } catch (error) {
        await supabase
          .from("creator_videos")
          .update({ views_checked_at: now, last_error: error instanceof Error ? error.message : "Erreur" })
          .eq("id", video.id);
        failed++;
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return { checked: (data ?? []).length, updated, failed };
}

/** Where to pay a creator: set by the creator (by token) or by an admin (by id). */
export async function setPayoutDetails(by: { token: string } | { id: string }, method: string, details: string) {
  if ("token" in by && !UUID.test(by.token)) return false;
  const query = db().from("creators").update({ payout_method: method, payout_details: details });
  const { data, error } = await ("token" in by ? query.eq("token", by.token) : query.eq("id", by.id)).select("id");
  return !error && (data?.length ?? 0) > 0;
}

/** A creator's Instagram account, set by the creator (by token) or an admin (by id). */
export async function setInstagramHandle(by: { token: string } | { id: string }, handle: string | null) {
  if ("token" in by && !UUID.test(by.token)) return false;
  const query = db().from("creators").update({ instagram_handle: handle });
  const { data, error } = await ("token" in by ? query.eq("token", by.token) : query.eq("id", by.id)).select("id");
  return !error && (data?.length ?? 0) > 0;
}

/** A creator renames their TikTok account (or moves to another one). */
export async function setTiktokHandle(token: string, handle: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!UUID.test(token)) return { ok: false, error: "Lien créateur invalide." };
  const { data, error } = await db().from("creators").update({ tiktok_handle: handle }).eq("token", token).select("id");
  if (error) return { ok: false, error: error.code === "23505" ? `@${handle} est déjà inscrit par un autre créateur.` : "Enregistrement impossible, réessaie." };
  return (data?.length ?? 0) > 0 ? { ok: true } : { ok: false, error: "Lien créateur invalide." };
}

/** Instagram views, entered by an admin. Never lowered by mistake: the new count must be a whole number. */
export async function setManualViews(videoId: string, views: number) {
  const { error } = await db()
    .from("creator_videos")
    .update({ views: Math.max(0, Math.round(views)), views_checked_at: new Date().toISOString(), views_declared_at: null, last_error: null })
    .eq("id", videoId)
    .eq("platform", "instagram");
  return !error;
}

/** A creator types the views of one of their Instagram reels (checked later by an admin). */
export async function declareInstagramViews(token: string, videoId: string, views: number): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!UUID.test(token) || !UUID.test(videoId)) return { ok: false, error: "Lien créateur invalide." };
  if (!Number.isInteger(views) || views < 0 || views > 50_000_000) return { ok: false, error: "Indique un nombre de vues valide." };
  const { data: creator } = await db().from("creators").select("id").eq("token", token).maybeSingle();
  if (!creator) return { ok: false, error: "Lien créateur invalide." };
  const { data: video } = await db()
    .from("creator_videos")
    .select("id, views")
    .eq("id", videoId)
    .eq("creator_id", creator.id)
    .eq("platform", "instagram")
    .eq("status", "active")
    .maybeSingle();
  if (!video) return { ok: false, error: "Reel introuvable." };
  if (views < Number(video.views)) return { ok: false, error: `Ce reel a déjà ${Number(video.views).toLocaleString("fr-FR")} vues : le nombre ne peut que monter.` };
  const now = new Date().toISOString();
  const { error } = await db()
    .from("creator_videos")
    .update({ views, views_checked_at: now, views_declared_at: now, verified_at: null, last_error: null })
    .eq("id", videoId);
  return error ? { ok: false, error: "Enregistrement impossible, réessaie." } : { ok: true };
}

/** Records a payment; returns the creator (for the notification) and the payout's id, or null. */
export async function recordPayout(creatorId: string, amountCents: number, note: string | null) {
  const supabase = db();
  const { data, error } = await supabase.from("creator_payouts").insert({ creator_id: creatorId, amount_cents: amountCents, note }).select("id").single();
  if (error || !data) return null;
  const { data: creator } = await supabase.from("creators").select("*").eq("id", creatorId).maybeSingle();
  return { payoutId: data.id as string, creator: (creator as Creator | null) ?? null };
}

/** Removes a creator for good, with their videos and payout history (cascade). */
export async function deleteCreator(creatorId: string) {
  if (!UUID.test(creatorId)) return false;
  const { error } = await db().from("creators").delete().eq("id", creatorId);
  return !error;
}

export async function setVideoStatus(videoId: string, status: "active" | "rejected", reason: string | null) {
  const { error } = await db()
    .from("creator_videos")
    .update({ status, rejected_reason: status === "rejected" ? reason : null })
    .eq("id", videoId);
  return !error;
}


/** An admin approved (or un-approved) a video despite its warnings. */
export async function setVideoVerified(videoId: string, verified: boolean) {
  const { error } = await db()
    .from("creator_videos")
    .update({ verified_at: verified ? new Date().toISOString() : null })
    .eq("id", videoId);
  return !error;
}

/** The admin corrects a post's format (video or carousel). */
export async function setVideoFormat(videoId: string, format: "video" | "carousel") {
  const { error } = await db().from("creator_videos").update({ format }).eq("id", videoId);
  return !error;
}

/** A creator adds or changes their email (which turns the reminders back on). */
export async function setCreatorEmail(token: string, email: string) {
  const { data, error } = await db()
    .from("creators")
    .update({ email, reminders_off_at: null })
    .eq("token", token)
    .select("id")
    .maybeSingle();
  return !error && !!data;
}

/** The "stop the reminders" link in every reminder. */
export async function stopCreatorReminders(token: string) {
  const { data, error } = await db()
    .from("creators")
    .update({ reminders_off_at: new Date().toISOString() })
    .eq("token", token)
    .select("id")
    .maybeSingle();
  return !error && !!data;
}
