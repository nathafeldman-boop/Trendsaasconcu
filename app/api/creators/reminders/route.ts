import { NextResponse } from "next/server";
import { listCreatorAccounts } from "@/lib/creators/store";
import { parisDay, upcomingBoost } from "@/lib/creators/program";
import { boostReminderEmail, reminderEmail, type ReminderSlot } from "@/lib/email/creator-reminder";
import { sendEmail } from "@/lib/email/send";
import { SITE_URL } from "@/lib/site";

// The creators' reminder agent, every 7 hours while they're awake. pg_cron
// (migration 0053) calls this at minute 0 of 7, 8, 14, 15, 21 and 22 h UTC, so
// that whatever the season it runs at 9:00, 16:00 and 23:00 Paris time; the
// other calls do nothing.
//   9 h and 16 h: every creator with an email, with a message that depends on
//     today's videos (none: post; one: one more?; two or more: keep going).
//   23 h: only the creators who posted nothing today ("tomorrow, post").
// ?slot=1|2|3 sends that slot now (still once per creator, day and slot).
// Boosted days: the boost emails, to everyone, at the same three times.
// Each email goes out at most once per creator, day and slot (Resend idempotency).
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SLOTS: Record<number, ReminderSlot> = { 9: 1, 16: 2, 23: 3 };

function parisHour(now = new Date()) {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false }).format(now));
}

export async function GET(request: Request) {
  const hour = parisHour();
  const forced = Number(new URL(request.url).searchParams.get("slot"));
  const slot: ReminderSlot | undefined = forced === 1 || forced === 2 || forced === 3 ? forced : SLOTS[hour];
  if (!slot) return NextResponse.json({ hour, skipped: true });

  const today = parisDay(new Date());
  const boosted = upcomingBoost()?.today === true;
  const creators = (await listCreatorAccounts()).filter((c) => c.email && !c.reminders_off_at);
  let eligible = 0;
  let sent = 0;
  for (const creator of creators) {
    const videosToday = creator.posts.filter((p) => p.counted && parisDay(p.postedAt) === today).length;
    if (!boosted && slot === 3 && videosToday > 0) continue;
    eligible++;
    const email = boosted ? boostReminderEmail(creator, slot, videosToday, SITE_URL) : reminderEmail(creator, slot, videosToday, SITE_URL);
    const key = `creator-reminder-v2-${creator.id}-${today}-${boosted ? "boost-" : ""}${slot}`;
    const ok = await sendEmail({ to: creator.email!, ...email, idempotencyKey: key });
    if (ok) sent++;
  }
  return NextResponse.json({ hour, slot, boosted, eligible, sent });
}
