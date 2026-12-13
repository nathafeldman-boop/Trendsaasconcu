import { NextResponse } from "next/server";
import { listCreatorAccounts } from "@/lib/creators/store";
import { parisDay, upcomingBoost } from "@/lib/creators/program";
import { boostReminderEmail, reminderEmail, type ReminderSlot } from "@/lib/email/creator-reminder";
import { sendEmail } from "@/lib/email/send";
import { SITE_URL } from "@/lib/site";

// The creators' reminder agent. pg_cron (migration 0045) calls this at minute 0
// of 10, 11, 17, 18, 20 and 21 h UTC, so that whatever the season it runs at
// 12:00, 19:00 and 22:00 Paris time; the other calls do nothing.
//   12 h and 19 h: every creator with an email, with a message that depends on
//     today's videos (none: post; one: one more?; two or more: keep going).
//   22 h: only the creators who posted nothing today ("tomorrow, post").
// Boosted days: the boost emails, to everyone, at the same three times.
// Each email goes out at most once per creator, day and slot (Resend idempotency).
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SLOTS: Record<number, ReminderSlot> = { 12: 1, 19: 2, 22: 3 };

function parisHour(now = new Date()) {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false }).format(now));
}

export async function GET() {
  const hour = parisHour();
  const slot: ReminderSlot | undefined = SLOTS[hour];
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
